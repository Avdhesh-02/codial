require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/user');

async function run() {
    await mongoose.connect(`mongodb://localhost/${process.env.DB}`);

    const users = await User.find({});

    for (const user of users) {
        // bcrypt hashes start with "$2", so skip those
        if (user.password.startsWith('$2')) continue;

        user.markModified('password');   // makes the pre-save hook run
        await user.save();
        console.log('Hashed:', user.email);
    }

    await mongoose.disconnect();
}

run().catch(console.error);