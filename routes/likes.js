const express = require('express') ;
const router = express.Router() ;

const Like = require('../controller/likes') ;
router.post('/toggle', Like.toggleLike) ;

module.exports = router ;