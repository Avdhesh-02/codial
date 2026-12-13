const Post = require('../models/posts') ;
const Comment = require('../models/comments') ;
const Like = require('../models/likes') ;

const fs = require('fs').promises;
const path = require('path');

// module.exports.create = async function(req,res){
    
//     try{
//         let post = await Post.create({
//             content : req.body.content ,
//             user : req.user._id
//         }) ;

//         if(req.xhr){
//             return res.status(200).json({
//                 data : {
//                     post : post
//                 } ,
//                 message : "Post Created"
//             }) ;
//         }

//         req.flash('success' , 'Post Uploaded') ;    
//         return res.redirect('/') ;
//     }
//     catch(err){
//         req.flash('error', 'Error in creating Post') ;
//         return ;
//     }
// }

module.exports.create = async function(req, res) {

    try {
        console.log("FILE:", req.file);

        let post = await Post.create({
            content: req.body.content,
            user: req.user._id,
            image: req.file ? '/uploads/posts/' + req.file.filename : null
        });

        await post.populate('user', 'name avatar');
        await post.populate('like');

        if(req.xhr){
            return res.status(200).json({
                data : {
                    post : post
                } ,
                message : "Post Created"
            }) ;
        }

        req.flash('success' , 'Post Uploaded') ;    
        return res.redirect('/') ;

    } catch(err) {
        console.log(err);
        return res.redirect('/');
    }
};

module.exports.destroy = async function(req, res){

    try{
        let post = await Post.findById(req.params.id) ;
        if (!post) {
            req.flash('error', 'Post not found') ;
            return res.redirect('/');
        }
        if (post.user.toString() !== req.user.id) {
            req.flash('error', 'Invalid User') ;
            return res.redirect('/');
        }

        //DELETING LIKES
        await Like.deleteMany({likeable: post, onModel: 'Post'}) ;
        await Like.deleteMany({likeable: { $in: post.comment }, onModel: 'Comment'});

        if (post.image) {

            const imagePath = path.join(__dirname, '..', post.image.replace(/^\/+/, ''));
            try {
                await fs.unlink(imagePath);
                console.log('Image deleted:', imagePath);
            } 
            catch (err) {
                if (err.code !== 'ENOENT') {
                    console.log('Image deletion error:', err);
                }
            }
        }

        await post.deleteOne() ;

        await Comment.deleteMany({
            post: req.params.id
        });

        if(req.xhr){
            return res.status(200).json({
                data : {
                    post_id : req.params.id
                } ,
                message : "Post deleted"
            }) ;
        }

        req.flash('success' , 'Post Deleted') ;
        return res.redirect('/');
    }

    catch(err){
        req.flash('error', 'Error in deleting Post') ;
        return res.redirect('/');
    }
};