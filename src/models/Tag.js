const { getDb } = require('../config/mongo');

const Tag = {
  collection: () => getDb().collection('tags'),
};

module.exports = Tag;
