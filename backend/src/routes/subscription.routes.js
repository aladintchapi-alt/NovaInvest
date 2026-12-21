import { Router } from 'express';
import {
  getCheckoutStatus,
  getSubscriptionStatus,
  initiateSubscription,
  listActivePacks,
  listMySubscriptions,
} from '../controllers/subscription.controller.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();

router.get('/packs', listActivePacks);
router.get('/', authenticate, listMySubscriptions);
router.get('/checkout/:externalRef', authenticate, getCheckoutStatus);
router.get('/:id', authenticate, getSubscriptionStatus);
router.post('/initiate', authenticate, initiateSubscription);

export default router;
