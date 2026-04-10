const { MongoClient } = require('mongodb');
require('dotenv').config();

const client = new MongoClient(process.env.MONGODB_URI);
let db;

const connectMongo = async () => {
  try {
    await client.connect();
    db = client.db();
    console.log('MongoDB connected successfully.');
  } catch (error) {
    console.error('Unable to connect to MongoDB:', error);
  }
};

const getDb = () => db;

module.exports = { connectMongo, getDb };
