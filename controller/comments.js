const Post = require('../models/posts') ;
const Comment = require('../models/comments') ;
const Like = require('../models/likes') ;
const commentMailer = require('../mailers/comments');
const queue = require('../config/kue') ;
const commentWorker = require('../workers/comment_email') ;

module.exports.create = async function (req, res) {
    try {
        const post = await Post.findById(req.body.post);

        if (!post) {
            req.flash('error', 'Post not found');
            return res.redirect('back');
        }

        const comment = await Comment.create({
            content: req.body.content,
            post: req.body.post,
            user: req.user._id
        });

        post.comment.push(comment);
        await post.save();

        await comment.populate('user', 'name email');
        
        //commentMailer.newComment(comment);
        let job = queue.create('emails', comment).save(function(err){
            if(err){
                console.log('error in saving comment' ,err) ;
                return ;
            }
        });

        req.flash('success', 'Comment posted Successfully');
        return res.redirect('/');

    } catch (err) {
        console.log(err);
        req.flash('error', 'Error in creating Comment');
        return res.redirect('back');
    }
};

module.exports.destroy = async function(req, res){

    try{
        let comment = await Comment.findById(req.params.id) ;

        if (!comment) {
            req.flash('error', 'Comment not found') ;
            return res.redirect('/');
        }
        if (comment.user.toString() !== req.user.id) {
            req.flash('error', 'Invalid User') ;
            return res.redirect('/');
        }

        let id = comment.post ;
        await comment.deleteOne()
        
        let post =  await Post.findByIdAndUpdate(id, { $pull: { comment : req.params.id } });
        await Like.deleteMany({likeable: comment._id, onModel: 'Comment'}) ;

        req.flash('success', 'Comment Deleted Successfully') ;
        return res.redirect('/');
    }

    catch(err){
        req.flash('error', 'Error in deleting Comment') ;
        return res.redirect('/');
    }
};