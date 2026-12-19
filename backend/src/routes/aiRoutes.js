const router = require('express').Router();
const Joi = require('joi');
const validate = require('../middlewares/validate');
const { proxyAiRequest } = require('../controllers/aiController');

const MAX_TEXT_LENGTH = 500;
const MAX_INTEGER = 2147483647;

const textSchema = Joi.object({
  text: Joi.string().trim().min(1).max(MAX_TEXT_LENGTH).required(),
}).required();

const questionSchema = Joi.object({
  question: Joi.string().trim().min(1).max(MAX_TEXT_LENGTH).required(),
}).required();

const budgetSchema = Joi.number().integer().positive().max(MAX_INTEGER);
const peopleSchema = Joi.number().integer().positive().max(MAX_INTEGER);
const preferenceSchema = Joi.string().trim().max(MAX_TEXT_LENGTH).allow('');

const bundleSchema = Joi.object({
  budget: budgetSchema.required(),
  people: peopleSchema.optional(),
  preference: preferenceSchema.optional(),
}).required();

const routingSchema = textSchema.keys({
  budget: budgetSchema.optional(),
  people: peopleSchema.optional(),
  preference: preferenceSchema.optional(),
});

router.post('/predict-intent', validate(textSchema), proxyAiRequest('predict-intent'));
router.post('/extract-order', validate(textSchema), proxyAiRequest('extract-order'));
router.post('/recommend-bundle', validate(bundleSchema), proxyAiRequest('recommend-bundle'));
router.post('/ask-menu', validate(questionSchema), proxyAiRequest('ask-menu'));
router.post('/route-intent', validate(routingSchema), proxyAiRequest('route-intent'));

router.get('/health', proxyAiRequest('health'));

module.exports = router;

