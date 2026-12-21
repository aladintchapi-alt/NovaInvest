import { Router } from 'express';
import { clickTask, getMyTaskPacks } from '../controllers/task.controller.js';
import { authenticate } from '../middlewares/auth.js';
import { clickLimiter } from '../middlewares/rateLimit.js';

const router = Router();

router.get('/my-packs', authenticate, getMyTaskPacks);
router.post('/:subscriptionId/click', authenticate, clickLimiter, clickTask);

export default router;
