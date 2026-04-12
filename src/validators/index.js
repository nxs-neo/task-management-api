const Joi = require('joi');

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const taskBaseSchema = {
  title: Joi.string().trim().min(1).max(200),
  description: Joi.string().max(2000).optional().allow(''),
  dueDate: Joi.date().iso().optional().allow(null),
  status: Joi.string().valid('pending', 'completed').optional(),
  category: Joi.string().trim().min(1).max(80).optional().allow(null),
  tags: Joi.array().items(Joi.string().trim().min(1).max(80)).max(30).optional(),
};

const createTaskSchema = Joi.object({
  ...taskBaseSchema,
  title: taskBaseSchema.title.required(),
})
  .rename('due_date', 'dueDate', { ignoreUndefined: true, override: true });

const updateTaskSchema = Joi.object({
  ...taskBaseSchema,
})
  .min(1)
  .rename('due_date', 'dueDate', { ignoreUndefined: true, override: true });

const categorySchema = Joi.object({
  name: Joi.string().trim().min(1).max(80).required(),
});

const tagSchema = Joi.object({
  name: Joi.string().trim().min(1).max(80).required(),
});

module.exports = {
  registerSchema,
  loginSchema,
  createTaskSchema,
  updateTaskSchema,
  categorySchema,
  tagSchema,
};
