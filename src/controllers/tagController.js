const { ObjectId } = require('mongodb');
const Tag = require('../models/Tag');
const Task = require('../models/Task');
const { tagSchema } = require('../validators');

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const extractDocument = (mongoResult) => {
  if (mongoResult && typeof mongoResult === 'object' && 'value' in mongoResult) {
    return mongoResult.value;
  }

  return mongoResult;
};

const replaceTagNameInTasks = async (userId, oldName, newName) => {
  const tasks = await Task.collection()
    .find({ userId, tags: oldName }, { projection: { tags: 1 } })
    .toArray();

  await Promise.all(tasks.map((task) => {
    const uniqueTags = Array.from(new Set(task.tags.map((tag) => (tag === oldName ? newName : tag))));

    return Task.collection().updateOne(
      { _id: task._id },
      { $set: { tags: uniqueTags, updatedAt: new Date() } }
    );
  }));
};

const createTag = async (req, res, next) => {
  try {
    const { error, value } = tagSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const existingTag = await Tag.collection().findOne({
      userId: req.user.id,
      name: {
        $regex: `^${escapeRegExp(value.name)}$`,
        $options: 'i',
      },
    });

    if (existingTag) {
      return res.status(400).json({ error: 'Tag already exists' });
    }

    const tag = {
      name: value.name,
      userId: req.user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await Tag.collection().insertOne(tag);
    tag._id = result.insertedId;

    return res.status(201).json(tag);
  } catch (err) {
    return next(err);
  }
};

const getTags = async (req, res, next) => {
  try {
    const tags = await Tag.collection()
      .find({ userId: req.user.id })
      .sort({ name: 1 })
      .toArray();

    return res.json(tags);
  } catch (err) {
    return next(err);
  }
};

const getTagById = async (req, res, next) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid Tag ID format' });

    const tag = await Tag.collection().findOne({
      _id: new ObjectId(req.params.id),
      userId: req.user.id,
    });

    if (!tag) return res.status(404).json({ error: 'Tag not found' });

    return res.json(tag);
  } catch (err) {
    return next(err);
  }
};

const updateTag = async (req, res, next) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid Tag ID format' });

    const { error, value } = tagSchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const currentTag = await Tag.collection().findOne({
      _id: new ObjectId(req.params.id),
      userId: req.user.id,
    });

    if (!currentTag) return res.status(404).json({ error: 'Tag not found' });

    const duplicateTag = await Tag.collection().findOne({
      _id: { $ne: new ObjectId(req.params.id) },
      userId: req.user.id,
      name: {
        $regex: `^${escapeRegExp(value.name)}$`,
        $options: 'i',
      },
    });

    if (duplicateTag) {
      return res.status(400).json({ error: 'Tag already exists' });
    }

    const updatedTagResult = await Tag.collection().findOneAndUpdate(
      { _id: new ObjectId(req.params.id), userId: req.user.id },
      {
        $set: {
          name: value.name,
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );

    const updatedTag = extractDocument(updatedTagResult);

    await replaceTagNameInTasks(req.user.id, currentTag.name, value.name);

    return res.json(updatedTag);
  } catch (err) {
    return next(err);
  }
};

const deleteTag = async (req, res, next) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid Tag ID format' });

    const deletedTagResult = await Tag.collection().findOneAndDelete({
      _id: new ObjectId(req.params.id),
      userId: req.user.id,
    });

    const deletedTag = extractDocument(deletedTagResult);

    if (!deletedTag) return res.status(404).json({ error: 'Tag not found' });

    await Task.collection().updateMany(
      { userId: req.user.id, tags: deletedTag.name },
      {
        $pull: { tags: deletedTag.name },
        $set: { updatedAt: new Date() },
      }
    );

    return res.json({ message: 'Tag deleted successfully' });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createTag,
  getTags,
  getTagById,
  updateTag,
  deleteTag,
};
