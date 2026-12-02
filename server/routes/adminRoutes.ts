import express from 'express';
import {
  createProductAdmin,
  deleteProductAdmin,
  listOrdersAdmin,
  listUsersAdmin,
  updateOrderStatusAdmin,
  updateProductAdmin,
  updateUserAdmin,
} from '../controllers/adminController.ts';
import { requireAdmin, requireAuth } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.post('/products', createProductAdmin);
router.patch('/products/:id', updateProductAdmin);
router.delete('/products/:id', deleteProductAdmin);

router.get('/users', listUsersAdmin);
router.patch('/users/:id', updateUserAdmin);

router.get('/orders', listOrdersAdmin);
router.patch('/orders/:id/status', updateOrderStatusAdmin);

export default router;
