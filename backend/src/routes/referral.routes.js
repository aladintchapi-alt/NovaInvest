import { Router } from 'express';
import { getReferralStats } from '../controllers/referral.controller.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();

router.get('/stats', authenticate, getReferralStats);

export default router;
