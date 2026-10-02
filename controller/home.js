const Post = require('../models/posts') ;
const User = require('../models/user') ;
const Like = require('../models/likes') ;

module.exports.home = async function(req,res){

    try{
        let posts = await Post.find({})
                    .sort('-createdAt')
                    .populate('user')
                    .populate({
                        path: 'comment',
                        populate: {
                            path: 'user'
                        },
                        populate: {
                            path: 'like'
                        },

                    })
                    .populate({
                        path: 'like',
                        populate: {
                            path: 'user'
                        }
                    });


        if (req.user) {
            posts.forEach(post => {
                post.isLiked = post.like.some(like => {
                    return like.user._id.toString() === req.user._id.toString();
                });

                post.comment.forEach(comment => {
                    comment.isLiked = comment.like.some(like => {
                        return like.user._id.toString() === req.user._id.toString();
                    });
                });
                
            });
        }

        let users = await User.find({}) ;
        return res.render('home',{
            title : 'Home' ,
            posts : posts ,
            users : users ,
            u : req.user
        }) ;
    }
    catch(err){
        console.log('Error in finding all users ',err) ;
        return ;   
    }
    
}