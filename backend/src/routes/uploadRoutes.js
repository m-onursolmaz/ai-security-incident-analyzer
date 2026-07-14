import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { handleSingleFileUpload } from '../middleware/uploadMiddleware.js';
import * as uploadController from '../controllers/uploadController.js';

const router = Router();

router.post('/upload-log', handleSingleFileUpload, asyncHandler(uploadController.uploadLogFile));

export default router;
