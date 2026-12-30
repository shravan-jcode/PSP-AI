import mongoose from 'mongoose';

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 10000 });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
    } catch (error) {
        console.error(`\nMongoDB connection failed: ${error.message}\n`);
        console.error('Check that:');
        console.error('  1. MONGO_URI in server/.env is correct (password has no < > brackets).');
        console.error('  2. MongoDB Atlas -> Network Access allows your IP (add 0.0.0.0/0 for testing).');
        console.error('  3. If using local MongoDB, the mongod service is running.\n');
        process.exit(1);
    }
};

export default connectDB;
