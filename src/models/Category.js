const { getDb } = require('../config/mongo');

const Category = {
  collection: () => getDb().collection('categories'),
};

module.exports = Category;
