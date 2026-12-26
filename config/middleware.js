const Message = require('../models/message') ;

module.exports.setflash = function(req, res, next) {

    res.locals.flash = {
        success: req.flash('success'),
        error: req.flash('error')
    };

    next();
};

module.exports.setUnreadMessages = async function(req, res, next) {
    try {
        if (req.isAuthenticated()) {
            res.locals.unreadMessages = await Message.countDocuments({
                recipient: req.user._id,
                read: false
            });
        }
    } catch (err) {
        console.log('Error in counting unread messages : ', err);
    }

    next();
};