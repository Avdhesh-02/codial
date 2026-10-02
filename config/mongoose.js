const mongoose = require('mongoose') ;
const env = require('./env');
mongoose.connect(`mongodb://localhost/${env.db}`) ;

const db = mongoose.connection ;

db.on('error', console.error.bind(console,'error in connetion')) ;
db.once('open',function(){
    console.log('mongo is running') ;
}) ;