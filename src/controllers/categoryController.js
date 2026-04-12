const { ObjectId } = require('mongodb');
const Category = require('../models/Category');
const Task = require('../models/Task');
const { categorySchema } = require('../validators');

const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const extractDocument = (mongoResult) => {
  if (mongoResult && typeof mongoResult === 'object' && 'value' in mongoResult) {
    return mongoResult.value;
  }

  return mongoResult;
};

const createCategory = async (req, res, next) => {
  try {
    const { error, value } = categorySchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const existingCategory = await Category.collection().findOne({
      userId: req.user.id,
      name: {
        $regex: `^${escapeRegExp(value.name)}$`,
        $options: 'i',
      },
    });

    if (existingCategory) {
      return res.status(400).json({ error: 'Category already exists' });
    }

    const category = {
      name: value.name,
      userId: req.user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await Category.collection().insertOne(category);
    category._id = result.insertedId;

    return res.status(201).json(category);
  } catch (err) {
    return next(err);
  }
};

const getCategories = async (req, res, next) => {
  try {
    const categories = await Category.collection()
      .find({ userId: req.user.id })
      .sort({ name: 1 })
      .toArray();

    return res.json(categories);
  } catch (err) {
    return next(err);
  }
};

const getCategoryById = async (req, res, next) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid Category ID format' });

    const category = await Category.collection().findOne({
      _id: new ObjectId(req.params.id),
      userId: req.user.id,
    });

    if (!category) return res.status(404).json({ error: 'Category not found' });

    return res.json(category);
  } catch (err) {
    return next(err);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid Category ID format' });

    const { error, value } = categorySchema.validate(req.body);
    if (error) return res.status(400).json({ error: error.details[0].message });

    const currentCategory = await Category.collection().findOne({
      _id: new ObjectId(req.params.id),
      userId: req.user.id,
    });

    if (!currentCategory) return res.status(404).json({ error: 'Category not found' });

    const duplicateCategory = await Category.collection().findOne({
      _id: { $ne: new ObjectId(req.params.id) },
      userId: req.user.id,
      name: {
        $regex: `^${escapeRegExp(value.name)}$`,
        $options: 'i',
      },
    });

    if (duplicateCategory) {
      return res.status(400).json({ error: 'Category already exists' });
    }

    const updatedCategoryResult = await Category.collection().findOneAndUpdate(
      { _id: new ObjectId(req.params.id), userId: req.user.id },
      {
        $set: {
          name: value.name,
          updatedAt: new Date(),
        },
      },
      { returnDocument: 'after' }
    );

    const updatedCategory = extractDocument(updatedCategoryResult);

    await Task.collection().updateMany(
      { userId: req.user.id, category: currentCategory.name },
      { $set: { category: value.name, updatedAt: new Date() } }
    );

    return res.json(updatedCategory);
  } catch (err) {
    return next(err);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    if (!ObjectId.isValid(req.params.id)) return res.status(400).json({ error: 'Invalid Category ID format' });

    const deletedCategoryResult = await Category.collection().findOneAndDelete({
      _id: new ObjectId(req.params.id),
      userId: req.user.id,
    });

    const deletedCategory = extractDocument(deletedCategoryResult);

    if (!deletedCategory) return res.status(404).json({ error: 'Category not found' });

    await Task.collection().updateMany(
      { userId: req.user.id, category: deletedCategory.name },
      { $set: { category: null, updatedAt: new Date() } }
    );

    return res.json({ message: 'Category deleted successfully' });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  createCategory,
  getCategories,
  getCategoryById,
  updateCategory,
  deleteCategory,
};
