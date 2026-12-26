const mongoose = require('mongoose') ;

const conversationSchema = new mongoose.Schema({
    // exactly two users
    participants : [{
        type : mongoose.Schema.Types.ObjectId,
        ref : 'User',
        required : true
    }],

    // "smallerId_biggerId", so the same two users can never have two conversations
    pairKey : {
        type : String,
        required : true,
        unique : true
    },

    // used for the preview in the inbox list
    lastMessage : {
        type : String,
        default : ''
    },
    lastMessageAt : {
        type : Date,
        default : Date.now
    },
    lastSender : {
        type : mongoose.Schema.Types.ObjectId,
        ref : 'User'
    }
}, {
    timestamps : true
}) ;

conversationSchema.index({ participants : 1, lastMessageAt : -1 }) ;

conversationSchema.statics.makePairKey = function(idA, idB){
    return [idA.toString(), idB.toString()].sort().join('_') ;
} ;

const Conversation = mongoose.model('Conversation', conversationSchema) ;
module.exports = Conversation ;