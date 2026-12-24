import { Router } from 'express';
import { getAdminDashboard } from '../controllers/admin/dashboard.controller.js';
import { getAdminFinance } from '../controllers/admin/finance.controller.js';
import {
  createAdminPack,
  deleteAdminPack,
  listAdminPacks,
  toggleAdminPack,
  updateAdminPack,
} from '../controllers/admin/packs.controller.js';
import { getAdminReferralsOverview } from '../controllers/admin/referrals.controller.js';
import {
  getAdminSettings,
  testAdminWhatsApp,
  updateAdminSettings,
} from '../controllers/admin/settings.controller.js';
import {
  activateAdminSubscription,
  cancelAdminSubscription,
  listAdminSubscriptions,
  resetSubscriptionCooldown,
} from '../controllers/admin/subscriptions.controller.js';
import {
  listAdminTransactions,
  validateAdminDeposit,
} from '../controllers/admin/transactions.controller.js';
import {
  adjustAdminUserBalance,
  assignAdminPackToUser,
  changeAdminUserRole,
  getAdminUserDetail,
  listAdminUsers,
  resetAdminUserPassword,
  toggleAdminUserBlock,
  toggleAdminUserFullWithdrawal,
} from '../controllers/admin/users.controller.js';
import {
  approveAdminWithdrawal,
  listAdminWithdrawals,
  rejectAdminWithdrawal,
  resendWithdrawalWhatsApp,
  updateWithdrawalServiceStatus,
} from '../controllers/admin/withdrawals.controller.js';
import { requireAdmin } from '../middlewares/admin.js';
import { authenticate } from '../middlewares/auth.js';
import { uploadImage } from '../middlewares/upload.js';

const router = Router();

router.use(authenticate, requireAdmin);

// 1. Dashboard KPIs & charts
router.get('/dashboard', getAdminDashboard);

// 1b. Finance, treasury & variable activity revenue overview
router.get('/finance', getAdminFinance);

// 2. Packs CRUD + Cloudinary image upload
router.get('/packs', listAdminPacks);
router.post('/packs', uploadImage.single('image'), createAdminPack);
router.put('/packs/:id', uploadImage.single('image'), updateAdminPack);
router.patch('/packs/:id/toggle', toggleAdminPack);
router.delete('/packs/:id', deleteAdminPack);

// 3. Subscriptions supervision
router.get('/subscriptions', listAdminSubscriptions);
router.post('/subscriptions/:id/activate', activateAdminSubscription);
router.patch('/subscriptions/:id/cancel', cancelAdminSubscription);
router.patch('/subscriptions/:id/reset-cooldown', resetSubscriptionCooldown);

// 4. Withdrawals management
router.get('/withdrawals', listAdminWithdrawals);
router.put('/withdrawals/service-status', updateWithdrawalServiceStatus);
router.patch('/withdrawals/:id/approve', uploadImage.single('proof'), approveAdminWithdrawal);
router.patch('/withdrawals/:id/reject', rejectAdminWithdrawal);
router.post('/withdrawals/:id/resend-whatsapp', resendWithdrawalWhatsApp);

// 5. Users management
router.get('/users', listAdminUsers);
router.get('/users/:id', getAdminUserDetail);
router.patch('/users/:id/balance', adjustAdminUserBalance);
router.patch('/users/:id/toggle-block', toggleAdminUserBlock);
router.patch('/users/:id/toggle-full-withdrawal', toggleAdminUserFullWithdrawal);
router.patch('/users/:id/role', changeAdminUserRole);
router.patch('/users/:id/reset-password', resetAdminUserPassword);
router.post('/users/:id/assign-pack', assignAdminPackToUser);

// 6. Referrals supervision
router.get('/referrals', getAdminReferralsOverview);

// 7. Transactions & manual deposit validation
router.get('/transactions', listAdminTransactions);
router.post('/transactions/:id/validate-deposit', validateAdminDeposit);
router.patch('/transactions/:id/validate-deposit', validateAdminDeposit);

// 8. Site settings
router.get('/settings', getAdminSettings);
router.put('/settings', uploadImage.single('logo'), updateAdminSettings);
router.post('/settings/test-whatsapp', testAdminWhatsApp);

export default router;
