const mongoose = require('mongoose') ;
const jwt = require('jsonwebtoken') ;
const env = require('./env') ;
const Conversation = require('../models/conversation') ;

module.exports.chatSocket = function(socketServer) {

    const io = require('socket.io')(socketServer, {
        cors: {
            origin: 'http://localhost:5000',
            methods: ['GET', 'POST']
        }
    });

    // Private chat sockets send a token. The old global chat sends none, so it is still allowed.
    io.use(function(socket, next) {
        const token = socket.handshake.auth && socket.handshake.auth.token ;

        if (!token) {
            return next() ;
        }

        try {
            const payload = jwt.verify(token, env.jwt_secret) ;

            if (payload.purpose !== 'socket') {
                return next(new Error('Unauthorized')) ;
            }

            socket.userId = payload.id ;
            return next() ;
        } catch (err) {
            return next(new Error('Unauthorized')) ;
        }
    });

    io.sockets.on('connection', function(socket) {
        console.log('New connection received:', socket.id);

        // every logged-in user gets a private room that only the server can send to
        if (socket.userId) {
            socket.join('user:' + socket.userId) ;
        }

        // remembers who the other person is in each conversation, so the database is asked only once
        socket.dmPartners = {} ;

        // typing indicator: tell the other person in the conversation
        socket.on('dm:typing', async function(data) {
            try {
                if (!socket.userId || !data || !mongoose.isValidObjectId(data.conversationId)) return ;

                let lookup = socket.dmPartners[data.conversationId] ;

                if (!lookup) {
                    lookup = Conversation.findOne({
                        _id : data.conversationId,
                        participants : socket.userId
                    }).then(function(conversation) {
                        if (!conversation) return null ;

                        const other = conversation.participants.find(function(id) {
                            return id.toString() !== socket.userId ;
                        }) ;

                        return other ? other.toString() : null ;
                    }) ;

                    socket.dmPartners[data.conversationId] = lookup ;
                }

                const partnerId = await lookup ;

                if (!partnerId) {
                    delete socket.dmPartners[data.conversationId] ;
                    return ;
                }

                io.to('user:' + partnerId).emit('dm:typing', {
                    conversationId : data.conversationId,
                    typing : Boolean(data.typing)
                }) ;
            } catch (err) {
                console.log('Error in typing event : ', err) ;
            }
        });

        socket.on('disconnect', function() {
            console.log('Socket disconnected:', socket.id);
        });

        // clients may only use the public room, so nobody can join "user:<id>" rooms
        socket.on('join_room', function(data) {
            if (!data || data.chatroom !== 'codial') return ;

            console.log('joining data receives..', data) ;

            socket.join(data.chatroom) ;
            io.in(data.chatroom).emit('user_joined', data) ;
        });

        socket.on('send_message', function(data) {
            if (!data || data.chatroom !== 'codial') return ;

            io.in(data.chatroom).emit('receive_message', data) ;
        });

    });
    return io;
};