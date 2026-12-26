require('dotenv').config();
const env = require('./config/env') ;
const morgan = require('morgan') ;

const express = require('express') ;
const app = express() ;
const port = 5000 ;
const path = require('path') ;

const expressLayouts = require('express-ejs-layouts');
app.use(expressLayouts);

app.use('/uploads', express.static(__dirname + '/uploads'));
//app.use(express.static('/assets'));
app.use(express.static(path.join(__dirname, env.asset_path)));
app.set('layout', './layout');

const session = require('express-session') ;
const passport = require('passport') ;
const passportLocal = require('./config/passport-local') ;
const passportJwt = require('./config/passport-jwt') ;
const passportGoogle = require('./config/passport-google-oauth2') ;
const flash = require('connect-flash') ;
const customMW = require('./config/middleware') ;

const chatServer = require('http').Server(app) ;
const chatSockets = require('./config/chat_socket').chatSocket(chatServer) ;
app.set('io', chatSockets) ;
chatServer.listen(8000) ;

const mongostore = require('connect-mongo').default ;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
const cookieParser = require('cookie-parser') ;
app.use(cookieParser());

app.use(morgan(env.morgan.mode,env.morgan.options));

const db = require('./config/mongoose') ;
const { connection } = require('mongoose');
const { Logger } = require('sass');

app.set('view engine','ejs') ;
app.set('views','./views') ;

app.use(session({
    name : 'Codial',
    secret : env.session_cookie_key ,
    saveUninitialized : false ,
    resave : false ,
    cookie : {
        maxAge : (1000*60*100)
    },
    store: mongostore.create({
        mongoUrl: 'mongodb://localhost/codial_db' ,
        autoRemove : 'disabled'
    }),
}))

app.use(passport.initialize());
app.use(passport.session()) ;

app.use(flash()) ;
app.use(customMW.setflash) ;

app.use(passport.setAuthenticatedUser);
app.use(customMW.setUnreadMessages);

app.use('/',require('./routes')) ;

app.listen(port,function(err){
    if(err){
        console.log(`Error in running : ${err}`) ;
    }
    console.log(`Server is running on port : ${port}`) ;
}) ;