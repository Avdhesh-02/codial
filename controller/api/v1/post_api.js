const Post = require('../../../models/posts') ;
const Comment = require('../../../models/comments') ;

module.exports.index = async function(req, res){

    let post = await Post.find({})
    .sort('-createdAt')
    .populate('user')
    .populate({
        path: 'comment',
            populate: {
            path: 'user'
            }
    }) ;

    return res.status(200).json({
        message : 'List of Posts' ,
        posts : post
    })
}

module.exports.destroy = async function(req, res){

    try{
        let post = await Post.findById(req.params.id) ;

        if(post.user == req.user.id){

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