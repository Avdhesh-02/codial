const passport = require('passport') ;
const LocalStrategy = require('passport-local').Strategy ;

const User = require('../models/user') ;

passport.use(new LocalStrategy({
        usernameField: 'email',
        passReqToCallback: true
    },
    async function (req, email, password, done) {
        try {
            const user = await User.findOne({ email: email });

            if (!user || !(await user.comparePassword(password))) {
                req.flash('error', 'Invalid username/password');
                return done(null, false);
            }

            return done(null, user);
        } catch (err) {
            req.flash('error', 'Error in finding User');
            return done(err);
        }
    }
));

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

    passport.checkAuthenticate = function (req, res, next) {
        if (req.isAuthenticated()) {
            return next();
        }

        if (req.xhr) {
            return res.status(401).json({ message: 'Please sign in' });
        }

        return res.redirect('/users/sign-in');
    };

    passport.setAuthenticatedUser = function(req, res,next){

        if(req.isAuthenticated()){
            res.locals.user = req.user ;
        }

        next() ;
    }

    module.exports = passport ;