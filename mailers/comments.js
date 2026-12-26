const nodeMailer = require('../config/nodemailer');

exports.newComment = (data) => {
    const htmlString = nodeMailer.renderTemplate({ data: data }, '/comments/newComment.ejs');

    nodeMailer.transporter.sendMail({
        from: 'ai.mint842@gmail.com',
        to: data.to,
        subject: 'New comment on your post',
        html: htmlString
    }, (err) => {
        if (err) {
            console.log('Error in sending mail', err);
            return;
        }
        console.log('Message Sent Successfully');
    });
};