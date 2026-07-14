import AppError from '../utils/AppError.js';
import { validateIncidentContent, validateIdParam, validateFeedbackBody } from '../utils/validators.js';
import { analyzeIncident } from '../services/analysisService.js';
import { sanitizeAnalysisForClient } from '../utils/sanitizeAnalysis.js';
import * as analysisRepository from '../repositories/analysisRepository.js';

export async function analyze(req, res) {
  const content = validateIncidentContent(req.body?.content);
  const result = await analyzeIncident(content);
  res.status(201).json(sanitizeAnalysisForClient(result));
}

export async function listAnalyses(req, res) {
  // Liste görünümü zaten yalnızca özet alanları içerir (recommendedActions dahil değildir).
  const analyses = analysisRepository.getRecentAnalyses();
  res.status(200).json({ analyses });
}

export async function getAnalysis(req, res) {
  const id = validateIdParam(req.params.id);
  const analysis = analysisRepository.getAnalysisById(id);
  if (!analysis) {
    throw new AppError('NOT_FOUND', `${id} kimlikli analiz bulunamadı.`, 404);
  }
  res.status(200).json(sanitizeAnalysisForClient(analysis));
}

export async function removeAnalysis(req, res) {
  const id = validateIdParam(req.params.id);
  const deleted = analysisRepository.deleteAnalysis(id);
  if (!deleted) {
    throw new AppError('NOT_FOUND', `${id} kimlikli analiz bulunamadı.`, 404);
  }
  res.status(200).json({ success: true });
}

export async function submitFeedback(req, res) {
  const id = validateIdParam(req.params.id);
  const helpful = validateFeedbackBody(req.body);
  const updated = analysisRepository.updateFeedback(id, helpful);
  if (!updated) {
    throw new AppError('NOT_FOUND', `${id} kimlikli analiz bulunamadı.`, 404);
  }
  res.status(200).json({ success: true, feedback: helpful });
}

export default { analyze, listAnalyses, getAnalysis, removeAnalysis, submitFeedback };
