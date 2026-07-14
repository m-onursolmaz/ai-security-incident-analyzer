import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import * as healthController from '../controllers/healthController.js';

const router = Router();

router.get('/health', asyncHandler(healthController.health));

export default router;
