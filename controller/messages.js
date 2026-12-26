const mongoose = require('mongoose') ;
const jwt = require('jsonwebtoken') ;
const env = require('../config/env') ;

const User = require('../models/user') ;
const Conversation = require('../models/conversation') ;
const Message = require('../models/message') ;

// only the fields that are safe to show to other users
function publicUser(u){
    return {
        _id : u._id.toString(),
        name : u.name,
        avatar : u.avatar || ''
    } ;
}

// all conversations of a user, newest first, with unread counts
async function getInbox(userId){
    const conversations = await Conversation.find({
            participants : userId,
            lastMessage : { $ne : '' }
        })
        .sort('-lastMessageAt')
        .populate('participants', 'name avatar') ;

    const unreadRows = await Message.aggregate([
        { $match : { recipient : userId, read : false } },
        { $group : { _id : '$conversation', count : { $sum : 1 } } }
    ]) ;

    const unreadMap = {} ;
    unreadRows.forEach(function(row){
        unreadMap[row._id.toString()] = row.count ;
    }) ;

    return conversations.map(function(c){
        const partner = c.participants.find(function(p){
            return p._id.toString() !== userId.toString() ;
        }) ;

        if(!partner) return null ;

        return {
            _id : c._id,
            partner : partner,
            lastMessage : c.lastMessage,
            lastMessageAt : c.lastMessageAt,
            lastFromMe : Boolean(c.lastSender && c.lastSender.toString() === userId.toString()),
            unread : unreadMap[c._id.toString()] || 0
        } ;
    }).filter(Boolean) ;
}

async function renderMessages(req, res, activeId){
    try{
        let active = null ;
        let messages = [] ;

        if(activeId){
            const conversation = await Conversation.findOne({
                _id : activeId,
                participants : req.user._id
            }).populate('participants', 'name avatar') ;

            if(!conversation){
                req.flash('error', 'Conversation not found') ;
                return res.redirect('/messages') ;
            }

            const partner = conversation.participants.find(function(p){
                return p._id.toString() !== req.user.id ;
            }) ;

            if(!partner){
                req.flash('error', 'This user no longer exists') ;
                return res.redirect('/messages') ;
            }

            active = { _id : conversation._id, partner : partner } ;

            // latest 200 messages, shown oldest first
            messages = await Message.find({ conversation : conversation._id })
                .sort('-createdAt')
                .limit(200) ;
            messages.reverse() ;

            // opening the chat means the messages are read
            await Message.updateMany(
                { conversation : conversation._id, recipient : req.user._id, read : false },
                { read : true }
            ) ;
        }

        const inbox = await getInbox(req.user._id) ;

        // header badge, calculated again because messages may have just been read
        res.locals.unreadMessages = await Message.countDocuments({
            recipient : req.user._id,
            read : false
        }) ;

        // short-lived token so the socket server knows who is connecting
        const socketToken = jwt.sign(
            { id : req.user.id, purpose : 'socket' },
            env.jwt_secret,
            { expiresIn : '12h' }
        ) ;

        return res.render('messages', {
            title : 'Codial | Messages',
            inbox : inbox,
            active : active,
            messages : messages,
            socketToken : socketToken
        }) ;
    }
    catch(err){
        console.log('Error in loading messages : ', err) ;
        req.flash('error', 'Error in loading messages') ;
        return res.redirect('/') ;
    }
}

module.exports.inbox = function(req, res){
    return renderMessages(req, res, null) ;
} ;

module.exports.open = function(req, res){
    if(!mongoose.isValidObjectId(req.params.conversationId)){
        req.flash('error', 'Conversation not found') ;
        return res.redirect('/messages') ;
    }

    return renderMessages(req, res, req.params.conversationId) ;
} ;

// Message button on a profile: find the conversation or create it, then open it
module.exports.start = async function(req, res){
    try{
        const otherId = req.params.userId ;

        if(!mongoose.isValidObjectId(otherId) || otherId === req.user.id){
            req.flash('error', 'You cannot start this conversation') ;
            return res.redirect('/messages') ;
        }

        const other = await User.findById(otherId) ;

        if(!other){
            req.flash('error', 'User not found') ;
            return res.redirect('/messages') ;
        }

        const pairKey = Conversation.makePairKey(req.user._id, other._id) ;

        const conversation = await Conversation.findOneAndUpdate(
            { pairKey : pairKey },
            { $setOnInsert : { participants : [req.user._id, other._id] } },
            { upsert : true, returnDocument : 'after' }
        ) ;

        return res.redirect('/messages/' + conversation.id) ;
    }
    catch(err){
        console.log('Error in starting conversation : ', err) ;
        req.flash('error', 'Error in starting conversation') ;
        return res.redirect('/messages') ;
    }
} ;

// AJAX: save a message and push it to both users live
module.exports.send = async function(req, res){
    try{
        const content = String(req.body.content || '').trim() ;

        if(!content || content.length > 2000){
            return res.status(400).json({ message : 'Message must be 1 to 2000 characters' }) ;
        }

        if(!mongoose.isValidObjectId(req.body.conversationId)){
            return res.status(400).json({ message : 'Invalid conversation' }) ;
        }

        const conversation = await Conversation.findOne({
            _id : req.body.conversationId,
            participants : req.user._id
        }) ;

        if(!conversation){
            return res.status(404).json({ message : 'Conversation not found' }) ;
        }

        const recipientId = conversation.participants.find(function(id){
            return id.toString() !== req.user.id ;
        }) ;

        const recipient = recipientId ? await User.findById(recipientId, 'name avatar') : null ;

        if(!recipient){
            return res.status(404).json({ message : 'User not found' }) ;
        }

        const message = await Message.create({
            conversation : conversation._id,
            sender : req.user._id,
            recipient : recipient._id,
            content : content
        }) ;

        conversation.lastMessage = content.slice(0, 100) ;
        conversation.lastMessageAt = message.createdAt ;
        conversation.lastSender = req.user._id ;
        await conversation.save() ;

        const payload = {
            conversationId : conversation.id,
            message : {
                _id : message.id,
                content : message.content,
                sender : req.user.id,
                createdAt : message.createdAt.toISOString()
            },
            sender : publicUser(req.user),
            recipient : publicUser(recipient)
        } ;

        const io = req.app.get('io') ;

        if(io){
            io.to('user:' + recipient.id).to('user:' + req.user.id).emit('dm:new', payload) ;
        }

        return res.status(200).json({ data : payload }) ;
    }
    catch(err){
        console.log('Error in sending message : ', err) ;
        return res.status(500).json({ message : 'Error in sending message' }) ;
    }
} ;

// AJAX: delete my own message for both people
module.exports.destroy = async function(req, res){
    try{
        if(!mongoose.isValidObjectId(req.params.messageId)){
            return res.status(400).json({ message : 'Invalid message' }) ;
        }

        // the sender condition means nobody can delete someone else's message
        const message = await Message.findOneAndDelete({
            _id : req.params.messageId,
            sender : req.user._id
        }) ;

        if(!message){
            return res.status(404).json({ message : 'Message not found' }) ;
        }

        // the inbox preview must show the newest message that is still left
        let last = null ;
        const conversation = await Conversation.findById(message.conversation) ;

        if(conversation){
            const latest = await Message.findOne({ conversation : conversation._id }).sort('-createdAt') ;

            if(latest){
                conversation.lastMessage = latest.content.slice(0, 100) ;
                conversation.lastMessageAt = latest.createdAt ;
                conversation.lastSender = latest.sender ;

                last = {
                    content : conversation.lastMessage,
                    createdAt : latest.createdAt.toISOString(),
                    sender : latest.sender.toString()
                } ;
            }
            else{
                // no messages left, so the conversation leaves the inbox list
                conversation.lastMessage = '' ;
                conversation.lastSender = undefined ;
            }

            await conversation.save() ;
        }

        const payload = {
            conversationId : message.conversation.toString(),
            messageId : message.id,
            senderId : req.user.id,
            wasUnread : !message.read,
            last : last
        } ;

        const io = req.app.get('io') ;

        if(io){
            io.to('user:' + message.recipient).to('user:' + req.user.id).emit('dm:deleted', payload) ;
        }

        return res.status(200).json({ data : payload }) ;
    }
    catch(err){
        console.log('Error in deleting message : ', err) ;
        return res.status(500).json({ message : 'Error in deleting message' }) ;
    }
} ;

// AJAX: mark a conversation as read (used when a message arrives while it is open)
module.exports.markRead = async function(req, res){
    try{
        if(!mongoose.isValidObjectId(req.params.conversationId)){
            return res.status(400).json({ message : 'Invalid conversation' }) ;
        }

        await Message.updateMany(
            { conversation : req.params.conversationId, recipient : req.user._id, read : false },
            { read : true }
        ) ;

        return res.status(200).json({ message : 'Marked as read' }) ;
    }
    catch(err){
        console.log('Error in marking read : ', err) ;
        return res.status(500).json({ message : 'Error in marking read' }) ;
    }
} ;

// AJAX: find people by name to start a new conversation
module.exports.search = async function(req, res){
    try{
        const q = String(req.query.q || '').trim().slice(0, 50) ;

        if(!q){
            return res.status(200).json({ data : { users : [] } }) ;
        }

        // escape special characters so the text is searched literally
        const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') ;

        const users = await User.find(
            { name : new RegExp(safe, 'i'), _id : { $ne : req.user._id } },
            'name avatar'
        ).limit(8) ;

        return res.status(200).json({ data : { users : users.map(publicUser) } }) ;
    }
    catch(err){
        console.log('Error in searching users : ', err) ;
        return res.status(500).json({ message : 'Error in searching users' }) ;
    }
} ;