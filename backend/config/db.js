const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/intelli-credit');
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.warn(`[WARN] Failed to connect to standard MongoDB: ${error.message}`);
    console.log(`[INFO] Spinning up local In-Memory MongoDB for zero-config hackathon demo...`);
    try {
      const mongoServer = await MongoMemoryServer.create();
      const mongoUri = mongoServer.getUri();
      await mongoose.connect(mongoUri);
      console.log(`In-Memory MongoDB Connected successfully at: ${mongoUri}`);
    } catch (memError) {
      console.error(`[CRITICAL] Could not start In-Memory DB: ${memError.message}`);
      process.exit(1);
    }
  }
};

module.exports = connectDB;
