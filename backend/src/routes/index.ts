import { Router } from 'express';

import authRoutes from '../modules/auth/auth.routes.js';

const router = Router();

// Authentication module
router.use('/auth', authRoutes);

// Future modules
// router.use('/employees', employeeRoutes);
// router.use('/departments', departmentRoutes);
// router.use('/attendance', attendanceRoutes);
// router.use('/payroll', payrollRoutes);

export default router;
