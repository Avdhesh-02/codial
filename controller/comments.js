const Post = require('../models/posts');
const Comment = require('../models/comments');
const Like = require('../models/likes');
const queue = require('../config/kue');
require('../workers/comment_email');

module.exports.create = async function (req, res) {
    try {
        const post = await Post.findById(req.body.post);
        if (!post) {
            if (req.xhr) return res.status(404).json({ message: 'Post not found' });
            req.flash('error', 'Post not found');
            return res.redirect('/');
        }

        const comment = await Comment.create({
            content: req.body.content,
            post: post._id,
            user: req.user._id
        });

        post.comment.push(comment);
        await post.save();

        await comment.populate('user', 'name email');
        await post.populate('user', 'name email');

        if (post.user && post.user.id !== req.user.id) {
            queue.create('emails', {
                to: post.user.email,
                authorName: post.user.name,
                commenterName: comment.user.name,
                content: comment.content
            }).save(function (err) {
                if (err) console.log('Error in queuing email', err);
            });
        }

        if (req.xhr) {
            return res.status(200).json({
                data: {
                    comment: {
                        _id: comment._id,
                        content: comment.content,
                        user: { name: comment.user.name }
                    }
                },
                message: 'Comment Created'
            });
        }

        req.flash('success', 'Comment posted Successfully');
        return res.redirect('/');
    } catch (err) {
        console.log(err);
        if (req.xhr) return res.status(500).json({ message: 'Error in creating Comment' });
        req.flash('error', 'Error in creating Comment');
        return res.redirect('/');
    }
};

module.exports.destroy = async function (req, res) {
    try {
        const comment = await Comment.findById(req.params.id);

        if (!comment || comment.user.toString() !== req.user.id) {
            if (req.xhr) return res.status(403).json({ message: 'Not allowed' });
            req.flash('error', 'Not allowed');
            return res.redirect('/');
        }

        await comment.deleteOne();
        await Post.findByIdAndUpdate(comment.post, { $pull: { comment: comment._id } });
        await Like.deleteMany({ likeable: comment._id, onModel: 'Comment' });

        if (req.xhr) {
            return res.status(200).json({ data: { comment_id: comment._id } });
        }

        req.flash('success', 'Comment Deleted Successfully');
        return res.redirect('/');
    } catch (err) {
        console.log(err);
        if (req.xhr) return res.status(500).json({ message: 'Error in deleting Comment' });
        req.flash('error', 'Error in deleting Comment');
        return res.redirect('/');
    }
};