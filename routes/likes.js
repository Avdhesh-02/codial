const express = require('express');
const router = express.Router();
const passport = require('passport');
const likesController = require('../controller/likes');

router.post('/toggle', passport.checkAuthenticate, likesController.toggleLike);

module.exports = router;