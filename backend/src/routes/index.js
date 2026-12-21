import { Router } from 'express';
import { getPublicSettings, listMyTransactions } from '../controllers/client.controller.js';
import { listActivePacks } from '../controllers/subscription.controller.js';
import { authenticate } from '../middlewares/auth.js';
import adminRoutes from './admin.routes.js';
import authRoutes from './auth.routes.js';
import healthRoutes from './health.routes.js';
import paymentRoutes from './payment.routes.js';
import referralRoutes from './referral.routes.js';
import subscriptionRoutes from './subscription.routes.js';
import taskRoutes from './task.routes.js';
import withdrawalRoutes from './withdrawal.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.get('/settings/public', getPublicSettings);
router.use('/auth', authRoutes);
router.get('/packs', listActivePacks);
router.get('/transactions', authenticate, listMyTransactions);
router.use('/subscriptions', subscriptionRoutes);
router.use('/payments', paymentRoutes);
router.use('/tasks', taskRoutes);
router.use('/referrals', referralRoutes);
router.use('/withdrawals', withdrawalRoutes);
router.use('/admin', adminRoutes);

export default router;
