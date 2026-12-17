const Joi = require('joi');

const productSchema = Joi.object({
  sku: Joi.string().pattern(/^[A-Z0-9_]+$/).required(),
  name: Joi.string().min(2).required(),
  variant: Joi.string().required(),
  category: Joi.string().required(),
  price: Joi.number().integer().positive().required(),
  stock: Joi.number().integer().min(0).required(),
});

const transactionSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        sku: Joi.string().required(),
        qty: Joi.number().integer().min(1).required(),
      }).rename('id', 'sku', { ignoreUndefined: true, override: true })
    )
    .min(1)
    .required(),
  payment: Joi.object({
    method: Joi.string().valid('cash', 'qris').required(),
  }).required(),
  channel: Joi.string().default('offline'),
});

module.exports = { productSchema, transactionSchema };