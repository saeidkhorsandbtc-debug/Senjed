import express from 'express';
import {
  getAllProducts,
  getProductById,
} from '../controllers/productController.ts';

const router = express.Router();

router.get('/', getAllProducts);
router.get('/:id', getProductById);

export default router;
