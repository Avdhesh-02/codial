const express = require('express') ;
const router = express.Router() ;

console.log('router loaded') ;

router.get('/', require('../controller/home').home) ;
router.use('/users', require('./users')) ;
router.use('/posts', require('./posts')) ;
router.use('/comments', require('./comments')) ;
router.use('/likes', require('./likes')) ;
router.use('/messages', require('./messages')) ;

router.use('/api', require('./api')) ;


module.exports = router ;