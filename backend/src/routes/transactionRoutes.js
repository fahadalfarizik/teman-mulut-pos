const router = require('express').Router();
const validate = require('../middlewares/validate');
const { transactionSchema } = require('../validators/schema');
const { getTransactions, createTransaction } = require('../controllers/transactionController');

router.get('/', getTransactions);
router.post('/', validate(transactionSchema), createTransaction);

module.exports = router;