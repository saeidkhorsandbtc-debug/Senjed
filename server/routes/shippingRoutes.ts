import express from 'express';
import {
  calculateShippingQuote,
  listShippingCities,
} from '../controllers/shippingController.ts';

const router = express.Router();

router.get('/cities', listShippingCities);
router.post('/quote', calculateShippingQuote);

export default router;
