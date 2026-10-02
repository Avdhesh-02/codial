const passport = require('passport') ;
const LocalStrategy = require('passport-local').Strategy ;

const User = require('../models/user') ;

passport.use(new LocalStrategy({
        usernameField : 'email' ,
        passReqToCallback : true
    },
    function(req, email, password, done){
        User.findOne({email : email})
            .then((user) => {
                if(!user || user.password != password){
                    req.flash('error', 'Invalid username/password') ;
                    return done(null, false) ;
                }

                return done(null, user) ;
            })
            .catch((err) => {
                req.flash('error', 'Error in finding User') ;
                return done(err) ;
            }) ;
    })) ;

    passport.serializeUser(function(user,done){
        done(null, user.id) ;
    }) ;

    passport.deserializeUser(function(id,done){
        User.findById(id)
            .then((user) => {
                return done(null, user) ;
            })
            .catch((err) =>{
                console.log('Error in finding User') ;
                return done(err) ;
            }) ;
    }) ;

    passport.checkAuthenticate = function(req, res, next){
        if(req.isAuthenticated()){
            return next() ;
        }

        return res.redirect('/users/sign-in') ;
    }

    passport.setAuthenticatedUser = function(req, res,next){

        if(req.isAuthenticated()){
            res.locals.user = req.user ;
        }

        next() ;
    }

    module.exports = passport ;