
const Joi = require('joi');

const MAX_POSTGRES_INTEGER = 2147483647;
const MAX_SKU_LENGTH = 64;
const MAX_ITEM_QUANTITY = 1000;
const MAX_CART_ITEMS = 100;

const skuSchema = Joi.string()
  .pattern(/^[A-Z0-9_]+$/)
  .max(MAX_SKU_LENGTH)
  .required();

const productSchema = Joi.object({
  sku: skuSchema,
  name: Joi.string().min(2).required(),
  variant: Joi.string().required(),
  category: Joi.string().required(),

  price: Joi.number()
    .integer()
    .positive()
    .max(MAX_POSTGRES_INTEGER)
    .required(),

  stock: Joi.number()
    .integer()
    .min(0)
    .max(MAX_POSTGRES_INTEGER)
    .required(),
});

const transactionItemSchema = Joi.object({
  sku: skuSchema,

  qty: Joi.number()
    .integer()
    .min(1)
    .max(MAX_ITEM_QUANTITY)
    .required(),
}).rename('id', 'sku', {
  ignoreUndefined: true,
  override: false,
});

const transactionSchema = Joi.object({
  items: Joi.array()
    .items(transactionItemSchema)
    .min(1)
    .max(MAX_CART_ITEMS)
    .required(),

  payment: Joi.object({
    method: Joi.string()
      .valid('cash', 'qris')
      .required(),
  }).required(),

  channel: Joi.string()
    .valid('offline')
    .default('offline'),
});

module.exports = {
  productSchema,
  transactionSchema,
};
