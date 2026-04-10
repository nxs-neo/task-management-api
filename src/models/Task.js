const { getDb } = require('../config/mongo');

const Task = {
  collection: () => getDb().collection('tasks')
};

module.exports = Task;
