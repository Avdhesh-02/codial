const fs = require('fs');
const rfs = require('rotating-file-stream');
const path = require('path');

const logDirectory = path.join(__dirname,'../production_logs');
if (!fs.existsSync(logDirectory)) {
    fs.mkdirSync(logDirectory);
}

const accessLogStream = rfs.createStream('access.log', {
    interval: '1d',
    path: logDirectory
});

const environment = {
    name: process.env.NODE_ENV || 'development',
    asset_path: '/assets',

    session_cookie_key: process.env.SESSION_COOKIE_KEY,
    db: process.env.DB,

    smtp: {
        host : process.env.HOST ,
        port :  process.env.PORT ,
        secure : process.env.SECURE === 'true' ,
        auth : {
            user : process.env.USER ,
            pass : process.env.PASS
        }
    },

    google_client_id: process.env.GOOGLE_CLIENT_ID,
    google_client_secret: process.env.GOOGLE_CLIENT_SECRET,
    google_callback_url: process.env.GOOGLE_CALLBACK_URL,

    jwt_secret: process.env.JWT_SECRET,
    morgan: {
        mode:'combined' ,
        options:{stream:accessLogStream}
    }
};

module.exports = environment;