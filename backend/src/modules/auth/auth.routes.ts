import { Router } from 'express';

import { login } from './auth.controller.js';
import { authLimiter } from '../../middleware/rate-limit.middleware.js';

const router = Router();

router.post('/login', authLimiter, login);

export default router;
