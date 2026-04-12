const Task = require('../models/Task');
const { ObjectId } = require('mongodb');
const { createTaskSchema, updateTaskSchema } = require('../validators');
const Category = require('../models/Category');
const Tag = require('../models/Tag');
const eventBus = require('../events/eventBus');
const { scheduleReminder, cancelReminder } = require('../services/reminderScheduler');

const extractDocument = (mongoResult) => {
  if (mongoResult && typeof mongoResult === 'object' && 'value' in mongoResult) {
    return mongoResult.value;
  }

  return mongoResult;
};

const normalizeTags = (tags = []) => Array.from(new Set(tags
  .map((tag) => tag.trim())
  .filter((tag) => tag.length > 0)));

const normalizeCategory = (category) => {
  if (category === undefined) {
    return undefined;
  }

  if (category === null) {
    return null;
  }

  return category.trim();
};

const ensureCategoryExists = async (userId, category) => {
  if (!category) {
    return true;
  }

  const existingCategory = await Category.collection().findOne({ userId, name: category });
  return Boolean(existingCategory);
};

const ensureTagsExist = async (userId, tags = []) => {
  if (!tags.length) {
    return;
  }

  const now = new Date();
  const operations = tags.map((name) => ({
    updateOne: {
      filter: { userId, name },
      update: {
        $setOnInsert: {
          userId,
          name,
          createdAt: now,
        },
        $set: {
          updatedAt: now,
        },
      },
      upsert: true,
    },
  }));

  await Tag.collection().bulkWrite(operations);
};

const createTask = async (req, res, next) => {
  try {
    const { error, value } = createTaskSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const category = normalizeCategory(value.category);
    const tags = normalizeTags(value.tags || []);

    const categoryExists = await ensureCategoryExists(req.user.id, category);
    if (!categoryExists) {
      return res.status(400).json({ error: 'Category does not exist' });
    }

    await ensureTagsExist(req.user.id, tags);

    const status = value.status || 'pending';

    const task = {
      title: value.title,
      description: value.description || '',
      dueDate: value.dueDate || null,
      status,
      category: category || null,
      tags,
      userId: req.user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: status === 'completed' ? new Date() : null,
    };

    const result = await Task.collection().insertOne(task);
    task._id = result.insertedId;

    if (task.status === 'completed') {
      eventBus.emit('task.completed', { task });
    } else {
      scheduleReminder(task);
    }

    res.status(201).json(task);
  } catch (err) {
    next(err);
  }
};

const getTasks = async (req, res, next) => {
  try {
    const tasks = await Task.collection()
      .find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .toArray();

    res.json(tasks);
  } catch (err) {
    next(err);
  }
};

const filterTasks = async (req, res, next) => {
  try {
    const { category, tags, status } = req.query;
    const query = { userId: req.user.id };

    if (category) {
      query.category = category;
    }

    if (status) {
      query.status = status;
    }

    if (tags) {
      const tagList = String(tags)
        .split(',')
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0);

      if (tagList.length) {
        query.tags = { $all: tagList };
      }
    }

    const tasks = await Task.collection()
      .find(query)
      .sort({ createdAt: -1 })
      .toArray();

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

    const currentTask = await Task.collection().findOne({
      _id: new ObjectId(req.params.id),
      userId: req.user.id,
    });

    if (!currentTask) {
      return res.status(404).json({ error: 'Task not found or unauthorized' });
    }

    const updates = { ...value };

    if (Object.prototype.hasOwnProperty.call(updates, 'category')) {
      updates.category = normalizeCategory(updates.category) || null;

      const categoryExists = await ensureCategoryExists(req.user.id, updates.category);
      if (!categoryExists) {
        return res.status(400).json({ error: 'Category does not exist' });
      }
    }

    if (Object.prototype.hasOwnProperty.call(updates, 'tags')) {
      updates.tags = normalizeTags(updates.tags || []);
      await ensureTagsExist(req.user.id, updates.tags);
    }

    const nextStatus = updates.status || currentTask.status;
    const statusChangedToCompleted = currentTask.status !== 'completed' && nextStatus === 'completed';

    if (statusChangedToCompleted) {
      updates.completedAt = new Date();
    }

    if (currentTask.status === 'completed' && nextStatus !== 'completed') {
      updates.completedAt = null;
    }

    updates.updatedAt = new Date();

    const updatedTaskResult = await Task.collection().findOneAndUpdate(
      { _id: new ObjectId(req.params.id), userId: req.user.id },
      { $set: updates },
      { returnDocument: 'after' }
    );

    const updatedTask = extractDocument(updatedTaskResult);

    if (!updatedTask) return res.status(404).json({ error: 'Task not found or unauthorized' });

    if (updatedTask.status === 'completed') {
      cancelReminder(updatedTask._id);
    } else {
      scheduleReminder(updatedTask);
    }

    if (statusChangedToCompleted) {
      eventBus.emit('task.completed', { task: updatedTask });
    }

    res.json(updatedTask);
  } catch (err) {
    next(err);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid Task ID format' });

    const deletedTaskResult = await Task.collection().findOneAndDelete({
      _id: new ObjectId(req.params.id),
      userId: req.user.id,
    });

    const deletedTask = extractDocument(deletedTaskResult);

    if (!deletedTask) return res.status(404).json({ error: 'Task not found or unauthorized' });

    cancelReminder(deletedTask._id);

    res.json({ message: 'Task deleted successfully' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createTask,
  getTasks,
  filterTasks,
  getTaskById,
  updateTask,
  deleteTask,
};
