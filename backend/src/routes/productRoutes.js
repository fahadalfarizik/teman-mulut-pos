const router = require('express').Router();
const validate = require('../middlewares/validate');
const { productSchema } = require('../validators/schema');
const { getProducts, createProduct } = require('../controllers/productController');

router.get('/', getProducts);
router.post('/', validate(productSchema), createProduct);

module.exports = router;