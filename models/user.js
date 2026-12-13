const mongoose = require('mongoose') ;
const bcrypt = require('bcrypt') ;

const multer = require('multer') ;
const path = require('path') ;
const Avatar_path = path.join('/uploads/user/avatar') ;

const userschema = new mongoose.Schema({
    email : {
        type : String,
        required : true,
        unique : true

    },
    password : {
        type : String,
        required : true
    },
    name : {
        type : String,
        required : true
    },
    avatar : {
        type : String
    }
} ,  {
    timestamps : true 
})

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, '..', Avatar_path)) ;
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9) ;
    cb(null, file.fieldname + '-' + uniqueSuffix) ;
  }
})

userschema.statics.uploadedAvatar = multer({storage : storage}).single('avatar') ;
userschema.statics.avatarPath = Avatar_path ;

// Hash the password before saving
userschema.pre('save', async function () {
    // Skip if unchanged, so a profile update doesn't hash it twice
    if (!this.isModified('password')) return;
    this.password = await bcrypt.hash(this.password, 10);
});

// Check a typed password against the stored hash
userschema.methods.comparePassword = function (password) {
    return bcrypt.compare(password, this.password);
};

// Remove the password whenever a user is converted to JSON
userschema.set('toJSON', {
    transform: function (doc, ret) {
        delete ret.password;
        return ret;
    }
});

const User = mongoose.model('User',userschema) ;
module.exports = User ;