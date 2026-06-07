const mongoose = require('mongoose');
const logger = require('./logger');

const connectDB = async () => {
  try {
    const connStr = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/smart-lms';
    
    mongoose.connection.on('connecting', () => {
      logger.info('Connecting to MongoDB database...');
    });

    mongoose.connection.on('connected', () => {
      logger.info(`MongoDB Connected successfully to: ${mongoose.connection.host}`);
    });

    mongoose.connection.on('disconnecting', () => {
      logger.warn('Disconnecting from MongoDB database...');
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB Disconnected.');
    });

    mongoose.connection.on('error', (err) => {
      logger.error('MongoDB connection error: %O', err);
    });

    await mongoose.connect(connStr, {
      maxPoolSize: 100, // Handle high concurrent load
      minPoolSize: 10,
      socketTimeoutMS: 45000,
      serverSelectionTimeoutMS: 5000,
      autoSelectFamily: false,
    });
  } catch (error) {
    logger.error('Failed to establish initial MongoDB connection: %O', error);
    process.exit(1);
  }
};

module.exports = connectDB;
