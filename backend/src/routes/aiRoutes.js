const router = require('express').Router();
const Joi = require('joi');
const validate = require('../middlewares/validate');
const { proxyAiRequest } = require('../controllers/aiController');

const textSchema = Joi.object({ text: Joi.string().trim().min(1).max(500).required() });
const questionSchema = Joi.object({ question: Joi.string().trim().min(1).max(500).required() });
const bundleSchema = Joi.object({
  budget: Joi.number().integer().positive().required(),
  people: Joi.number().integer().positive().optional(),
  preference: Joi.string().max(500).allow('').optional(),
});
const routingSchema = textSchema.keys({
  budget: Joi.number().integer().positive().optional(),
  people: Joi.number().integer().positive().optional(),
  preference: Joi.string().max(500).allow('').optional(),
});

const endpoints = [
  ['predict-intent', textSchema],
  ['extract-order', textSchema],
  ['recommend-bundle', bundleSchema],
  ['ask-menu', questionSchema],
  ['route-intent', routingSchema],
];
for (const [endpoint, schema] of endpoints) {
  router.post('/' + endpoint, validate(schema), proxyAiRequest(endpoint));
}
module.exports = router;
