const Joi = require('joi');

const registerSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

const createTaskSchema = Joi.object({
  title: Joi.string().required(),
  description: Joi.string().optional().allow(''),
  dueDate: Joi.date().iso().optional(),
  status: Joi.string().valid('pending', 'completed').optional(),
});

const updateTaskSchema = Joi.object({
  title: Joi.string().optional(),
  description: Joi.string().optional().allow(''),
  dueDate: Joi.date().iso().optional(),
  status: Joi.string().valid('pending', 'completed').optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  createTaskSchema,
  updateTaskSchema,
};
