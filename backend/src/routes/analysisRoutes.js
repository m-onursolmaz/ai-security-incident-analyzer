import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import * as analysisController from '../controllers/analysisController.js';
import * as reportController from '../controllers/reportController.js';

const router = Router();

router.post('/analyze', asyncHandler(analysisController.analyze));
router.get('/analyses', asyncHandler(analysisController.listAnalyses));
router.get('/analyses/:id', asyncHandler(analysisController.getAnalysis));
router.delete('/analyses/:id', asyncHandler(analysisController.removeAnalysis));
router.post('/analyses/:id/feedback', asyncHandler(analysisController.submitFeedback));
router.post('/analyses/:id/report/pdf', asyncHandler(reportController.downloadPdfReport));
router.post('/analyses/:id/report/markdown', asyncHandler(reportController.downloadMarkdownReport));

export default router;
