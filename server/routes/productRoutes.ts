import express from 'express';
import {
  createProductReview,
  getAllProducts,
  getProductById,
  getProductReviews,
} from '../controllers/productController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.get('/', getAllProducts);
router.get('/:id/reviews', getProductReviews);
router.post('/:id/reviews', requireAuth, createProductReview);
router.get('/:id', getProductById);

export default router;
