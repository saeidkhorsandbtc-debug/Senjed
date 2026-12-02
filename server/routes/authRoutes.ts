import express from 'express';
import {
  getAdminStatus,
  getMe,
  loginUser,
  registerUser,
  setupInitialAdmin,
} from '../controllers/authController.ts';
import { requireAuth } from '../middleware/authMiddleware.ts';

const router = express.Router();

router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', requireAuth, getMe);
router.get('/admin-status', getAdminStatus);
router.post('/setup-admin', setupInitialAdmin);

export default router;
