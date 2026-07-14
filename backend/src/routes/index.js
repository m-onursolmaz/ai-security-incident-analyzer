import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import analysisRoutes from './analysisRoutes.js';
import uploadRoutes from './uploadRoutes.js';

const router = Router();

router.use(healthRoutes);
router.use(analysisRoutes);
router.use(uploadRoutes);

export default router;
