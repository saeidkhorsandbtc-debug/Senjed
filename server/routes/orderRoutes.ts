import express from 'express';
import { createOrder, getMyOrders } from '../controllers/orderController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.use(requireAuth);
router.post('/', createOrder);
router.get('/my', getMyOrders);

export default router;
