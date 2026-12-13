const Post = require('../../../models/posts') ;
const Like = require('../../../models/likes');
const Comment = require('../../../models/comments') ;

module.exports.index = async function (req, res) {
    try {
        const posts = await Post.find({})
            .sort('-createdAt')
            .populate('user', 'name avatar')
            .populate({
                path: 'comment',
                populate: { path: 'user', select: 'name avatar' }
            });

        return res.status(200).json({
            message: 'List of Posts',
            posts: posts
        });
    } catch (err) {
        console.log(err);
        return res.status(500).json({ message: 'Internal server Error' });
    }
};

module.exports.destroy = async function(req, res){

    try{
        let post = await Post.findById(req.params.id) ;

        if(post.user == req.user.id){

            await Like.deleteMany({ likeable: post._id, onModel: 'Post' });
            await Like.deleteMany({ likeable: { $in: post.comment }, onModel: 'Comment' });
            await post.deleteOne() ;
            await Comment.deleteMany({post: req.params.id });

            return res.status(200).json({
                message : "Post Deleted Successfully"
            }) ;

        }

        else{

            return res.status(401).json({
                message : "you cannot delete this post !"
            }) ;

        }
        
        
    }

    catch(err){
        return res.status(500).json({
            message : "Internal server Error"
        }) ;
    }
};