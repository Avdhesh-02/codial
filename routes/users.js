const express = require('express') ;
const router = express.Router() ;
const passport = require('passport') ;

console.log('router loaded') ;

router.get('/profile/:id', passport.checkAuthenticate, require('../controller/users').profile) ;
router.post('/update/:id', passport.checkAuthenticate, require('../controller/users').update) ;
router.get('/sign-up', require('../controller/users').signUp) ;
router.get('/sign-in', require('../controller/users').signIn) ;

router.post('/create',require('../controller/users').create) ;
router.post('/createSession', passport.authenticate(
    'local',
    {failureRedirect : '/users/sign-in'}
) ,require('../controller/users').createSession) ;

router.get('/sign-out', require('../controller/users').destroysession) ;

router.get('/auth/google' , passport.authenticate('google' , {scope : ['profile','email']})) ;
router.get('/auth/google/callback', passport.authenticate('google', {failureRedirect : '/users/sign-in'}),require('../controller/users').createSession) ;

module.exports = router ;