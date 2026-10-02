const User = require("../models/user");
const fs = require('fs') ;
const path = require('path') ;

module.exports.profile = async function(req,res){
    try{
        let user = await User.findById(req.params.id) ;

        return res.render("profile", {
            title: "User Profile",
            profile_user : user,
        });
    }
    catch(err){
        console.log('Error in Finding profile : ', err);
        return;
    }
}

module.exports.signUp = function(req,res){
    if(req.isAuthenticated()){
        return res.redirect('/users/profile') ;
    }

    return res.render('sign_up', {
        title : 'Codial | sign up' 
    }) ;
}

module.exports.signIn = function(req,res){
    if(req.isAuthenticated()){
        return res.redirect('/users/profile') ;
    }

    return res.render('sign_in', {
        title : 'Codial | sign in' 
    }) ;
}

module.exports.create = function(req, res) {

    if (req.body.password != req.body.confirm_password) {
        return res.redirect('/users/sign-up');
    }

    User.findOne({ email: req.body.email })
        .then((user) => {

            if (!user) {

                return User.create(req.body)
                    .then((user) => {
                        return res.redirect('/users/sign-in');
                    });

            } else {

                return res.redirect('/users/sign-up');

            }

        })
        .catch((err) => {
            console.log('Error in creating profile:', err);
            return;
        });

}

module.exports.createSession = function(req, res) {

    // User.findOne({ email: req.body.email })
    //     .then((user) => {

    //         if (!user) {
    //             return res.redirect('/users/sign-in');
    //         }

    //         if (user.password !== req.body.password) {
    //             return res.redirect('/users/sign-in');
    //         }

    //         res.cookie('user_id', user.id);
    //         return res.redirect('/users/profile');

    //     })
    //     .catch((err) => {

    //         console.log('Error in signing in:', err);
    //         return;

    //     });

    req.flash('success' , 'login Successfully') ;

    return res.redirect('/') ;
}

module.exports.destroysession = function(req, res) {

    req.logout(function(err) {

        if (err) {
            console.log('Error in logout:', err);
            return res.redirect('/');
        }

        req.session.destroy(function(err) {

            if (err) {
                console.log('Error in destroying session:', err);
                return res.redirect('/');
            }

            res.clearCookie('Codial');

            return res.redirect('/users/sign-in');
        });
    });
};

module.exports.update = async function(req, res){
    if(req.user.id == req.params.id){
        // User.findByIdAndUpdate(req.params.id , req.body)
        //     .then((user) => {
        //         return res.redirect(req.get('Referrer') || '/');
        //     })
        //     .catch((err) => {
        //         console.log('Error in Updating Profile') ;
        //         return ;
        //     })

        try{
            let user = await User.findById(req.params.id) ;
            User.uploadedAvatar(req, res, function(err){
                if(err){
                    console.log('Multer Error', err) ;
                }
                
                user.name = req.body.name ;
                user.email = req.body.email ;
                
                if(req.file){

                    if(user.avatar){
                        fs.unlinkSync(path.join(__dirname , '..' , user.avatar)) ;
                    }

                    user.avatar = User.avatarPath + '/' + req.file.filename ;
                    console.log(user.avatar) ;
                }

                user.save() ;
                return res.redirect('/') ;

            }) ;
        }
        catch(err){
            req.flash('error', 'err') ;
            res.redirect('/') ;
        }
    }
    else{
        req.flash('error' , 'Unauthorized') ;
        return res.status(401).send('Unauthorized') ;
    }
}