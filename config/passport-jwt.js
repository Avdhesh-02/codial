const passport = require('passport') ;
const JwtStrategy = require('passport-jwt').Strategy ;
const ExtractJwt = require('passport-jwt').ExtractJwt ;
const env = require('./env')

const User = require('../models/user') ;

let opts = {
    jwtFromRequest : ExtractJwt.fromAuthHeaderAsBearerToken() ,
    secretOrKey : env.jwt_secret
}

passport.use(new JwtStrategy(opts , function(payload, done){

    User.findById(payload._id)
        .then((user) => {
            if(!user) return done(null, false) ;
            else return done(null, user) ;
        })
        .catch((err) =>{
            console.log('Error in finding User in JWT') ;
            return ;
        }) ;

})) ;

module.exports = passport ;