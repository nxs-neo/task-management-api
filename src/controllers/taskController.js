const Task = require('../models/Task');
const { ObjectId } = require('mongodb');
const { createTaskSchema, updateTaskSchema } = require('../validators');

const createTask = async (req, res, next) => {
  try {
    const { error, value } = createTaskSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const task = { 
      ...value, 
      userId: req.user.id, 
      status: value.status || 'pending',
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    const result = await Task.collection().insertOne(task);
    task._id = result.insertedId;

    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
};

const getTasks = async (req, res, next) => {
  try {
    const tasks = await Task.collection().find({ userId: req.user.id }).toArray();
    res.json(tasks);
  } catch (err) {
    next(err);
  }
};

const getTaskById = async (req, res, next) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid Task ID format' });
    
    const task = await Task.collection().findOne({ _id: new ObjectId(req.params.id), userId: req.user.id });
    if (!task) return res.status(404).json({ error: 'Task not found or unauthorized' });
    
    res.json(task);
  } catch (err) {
    next(err);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const { error, value } = updateTaskSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid Task ID format' });

    value.updatedAt = new Date();

    const result = await Task.collection().findOneAndUpdate(
      { _id: new ObjectId(req.params.id), userId: req.user.id },
      { $set: value },
      { returnDocument: 'after' }
    );

    if (!result) return res.status(404).json({ error: 'Task not found or unauthorized' });
    res.json(result);
  } catch (err) {
    next(err);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid Task ID format' });

    const result = await Task.collection().findOneAndDelete({ _id: new ObjectId(req.params.id), userId: req.user.id });
    
    if (!result) return res.status(404).json({ error: 'Task not found or unauthorized' });
    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = { createTask, getTasks, getTaskById, updateTask, deleteTask };
