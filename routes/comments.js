const express = require('express') ;
const router = express.Router() ;
const passport = require('passport') ;

router.post('/create', passport.checkAuthenticate , require('../controller/comments').create) ;
router.get('/destroy/:id', passport.checkAuthenticate , require('../controller/comments').destroy) ;


module.exports = router ;