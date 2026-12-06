const Joi = require('joi');

const productSchema = Joi.object({
  name: Joi.string().min(2).required(),
  price: Joi.number().positive().required(),
  stock: Joi.number().integer().min(0).required(),
  category: Joi.string().optional(),
});

const transactionSchema = Joi.object({
  items: Joi.array()
    .items(
      Joi.object({
        productId: Joi.alternatives(Joi.string(), Joi.number()).required(),
        quantity: Joi.number().integer().min(1).required(),
        price: Joi.number().positive().required(),
      })
    )
    .min(1)
    .required(),
  paymentMethod: Joi.string().valid('cash', 'qris', 'transfer').required(),
  channel: Joi.string().default('offline'),
  total: Joi.number().positive().required(),
});

module.exports = { productSchema, transactionSchema };