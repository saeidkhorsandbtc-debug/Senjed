import express from 'express';
import { chatWithHerbalist } from '../controllers/aiController.ts';

const router = express.Router();

router.post('/chat', chatWithHerbalist);

export default router;
