import { Router } from 'express';
import { listMyWithdrawals, requestWithdrawal } from '../controllers/withdrawal.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { withdrawalLimiter } from '../middlewares/rateLimit.js';

const router = Router();

router.get('/', authenticate, listMyWithdrawals);
router.post('/request', authenticate, withdrawalLimiter, requestWithdrawal);

export default router;
