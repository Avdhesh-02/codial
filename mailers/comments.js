const nodeMailer = require('../config/nodemailer') ;

exports.newComment = (comment) => {

    let htmlString = nodeMailer.renderTemplate({comment:comment} , '/comments/newComment.ejs') ;

    nodeMailer.transporter.sendMail({

        from : 'ai.mint842@gmail.com' ,
        to : comment.user.email ,
        subject : 'New comment' ,
        html : htmlString
    },
    (err,info) => {
        if(err){
            console.log('Error in sending mail' , err) ;
            return ; 
        }

        console.log('Message Sent Successfully') ;
        return ;
    })
}