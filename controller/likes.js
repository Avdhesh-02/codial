const Like = require('../models/likes') ;
const Post = require('../models/posts') ;
const Comment = require('../models/comments') ;

module.exports.toggleLike = async function(req,res){
    try{
        let likeable ;
        let deleted = false ;

        if (!['Post', 'Comment'].includes(req.query.type)){
            return res.status(400).json({ message: 'Invalid type' });
        }

        const Model = req.query.type === 'Post' ? Post : Comment;
        likeable = await Model.findById(req.query.id);

        if (!likeable){
            return res.status(404).json({ message: 'Item not found' });
        }

        let existingLike = await Like.findOne({
            likeable : req.query.id ,
            onModel : req.query.type ,
            user : req.user._id
        }) ;

        if(existingLike){
            likeable.like.pull(existingLike._id) ;
            await likeable.save() ;

            await existingLike.deleteOne();
            deleted = true ;
        }
        else{
            let newLike = await Like.create({
                user : req.user._id ,
                likeable : req.query.id ,
                onModel : req.query.type
            });

            likeable.like.push(newLike._id) ;
            await likeable.save() ;
        }

        return res.status(200).json({
            message: 'request Successfull',
            data: {
                deleted: deleted
            }
        });

    }
    catch(err){
        console.log('Error : ', err) ;
        return res.status(500).json({
            message: 'Internal serverr Error',
        });
    }
}