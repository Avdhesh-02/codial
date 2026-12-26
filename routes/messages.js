const express = require('express') ;
const router = express.Router() ;
const passport = require('passport') ;
const messagesController = require('../controller/messages') ;

router.get('/', passport.checkAuthenticate, messagesController.inbox) ;
router.get('/search', passport.checkAuthenticate, messagesController.search) ;
router.get('/start/:userId', passport.checkAuthenticate, messagesController.start) ;
router.post('/send', passport.checkAuthenticate, messagesController.send) ;
router.post('/delete/:messageId', passport.checkAuthenticate, messagesController.destroy) ;
router.post('/read/:conversationId', passport.checkAuthenticate, messagesController.markRead) ;

// keep this last, it matches any single id
router.get('/:conversationId', passport.checkAuthenticate, messagesController.open) ;

module.exports = router ;