const nodeMailer = require('nodemailer') ;
const ejs = require('ejs') ;
const path = require('path') ;
const env = require('./env')

let transporter = nodeMailer.createTransport(env.smtp);

let renderTemplate = (data, relativepath) => {
    let mainHtml ;
    ejs.renderFile(
        path.join(__dirname, '../views/mailers' , relativepath),
        data,
        function(err,template){
            if(err){
                console.log('error in rendering html' ,err) ;
                return ;
            }
            mainHtml = template ;
        }
    )

    return mainHtml ;
}

module.exports = {
    transporter,
    renderTemplate
};