const express = require('express') ;
const router = express.Router() ;
const passport = require('passport') ;
const upload = require('../config/multer');

// router.post('/create', passport.checkAuthenticate , require('../controller/posts').create) ;

router.post('/create', passport.checkAuthenticate, upload.single('image'), require('../controller/posts').create);
router.get('/destroy/:id', passport.checkAuthenticate , require('../controller/posts').destroy) ;

module.exports = router ;