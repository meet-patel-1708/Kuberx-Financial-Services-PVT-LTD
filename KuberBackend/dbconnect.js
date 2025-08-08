    const mongoose = require('mongoose');
    const DB_URL = 'mongodb://127.0.0.1:27017/Kuberx'; // use localhost instead of 192.168.0.115


    async function connectDb() {
        try {
            console.log('🔄 Attempting to connect to MongoDB...');
            console.log('📍 Connection URL:', DB_URL);
            
            await mongoose.connect(DB_URL);
            
            console.log('✅ MongoDB Connected Successfully');
            console.log('🗄️  Connected to database:', mongoose.connection.name);

            // Wait a moment for the connection to be fully established
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            const db = mongoose.connection.db;
            const collections = await db.listCollections().toArray();
            console.log('📋 Available collections:', collections.map(c => c.name));
            
            return mongoose.connection;
        } catch (error) {
            console.error('❌ Cannot connect to MongoDB:', error.message);
            console.error('🔧 Please ensure MongoDB is running on your system');
            process.exit(1);
        }
    }

    // Handle connection events
    mongoose.connection.on('connected', () => {
        console.log('🟢 Mongoose connected to MongoDB');
    });

    mongoose.connection.on('error', (err) => {
        console.error('🔴 Mongoose connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
        console.log('🟡 Mongoose disconnected');
    });

    module.exports = connectDb;