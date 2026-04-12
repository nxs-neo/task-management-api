const { MongoClient } = require('mongodb');
require('dotenv').config();

const client = new MongoClient(process.env.MONGODB_URI);
let db;

const connectMongo = async () => {
  try {
    await client.connect();
    db = client.db();

    await db.collection('tasks').createIndex({ userId: 1, dueDate: 1 });
    await db.collection('categories').createIndex({ userId: 1, name: 1 }, { unique: true });
    await db.collection('tags').createIndex({ userId: 1, name: 1 }, { unique: true });

    console.log('MongoDB connected successfully.');
  } catch (error) {
    console.error('Unable to connect to MongoDB:', error);
    throw error;
  }
};

const getDb = () => db;

module.exports = { connectMongo, getDb };
