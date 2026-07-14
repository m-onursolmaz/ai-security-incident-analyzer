import config from '../config/index.js';
import AppError from '../utils/AppError.js';
import { extractIOCs, mergeIOCs } from './iocExtractor.js';
import { analyzeIncidentWithAI } from './openaiService.js';
import { lookupMitreTechnique } from '../config/mitreCatalog.js';
import * as analysisRepository from '../repositories/analysisRepository.js';

const VALID_RISK_LEVELS = new Set(config.RISK_LEVELS);
const VALID_PRIORITIES = new Set(config.ACTION_PRIORITIES);

function ensureArray(value) {
  return Array.isArray(value) ? value : [];
}

function normalizeRiskLevel(riskLevel) {
  if (typeof riskLevel === 'string') {
    const match = config.RISK_LEVELS.find(
      (level) => level.toLowerCase() === riskLevel.trim().toLowerCase()
    );
    if (match) return match;
  }
  return 'Medium';
}

function normalizeAttackType(attackType) {
  const primary =
    attackType && typeof attackType.primary === 'string' && attackType.primary.trim()
      ? attackType.primary.trim()
      : 'Belirsiz (Unknown)';
  const additional = ensureArray(attackType?.additional)
    .filter((item) => typeof item === 'string' && item.trim())
    .map((item) => item.trim());
  return { primary, additional };
}

function normalizeMitreTechniques(techniques) {
  return ensureArray(techniques)
    .filter((t) => t && typeof t.id === 'string' && t.id.trim())
    .map((t) => {
      const id = t.id.trim().toUpperCase();
      const catalogEntry = lookupMitreTechnique(id);
      const reason = typeof t.reason === 'string' && t.reason.trim() ? t.reason.trim() : 'Belirtilmedi.';

      if (catalogEntry) {
        return {
          id,
          name: catalogEntry.name,
          description: catalogEntry.description,
          reason,
          verified: true,
        };
      }

      return {
        id,
        name: typeof t.name === 'string' && t.name.trim() ? t.name.trim() : 'Unverified Technique',
        description:
          'Bu teknik AI tarafından önerilmiştir ancak yerel MITRE ATT&CK kataloğunda doğrulanamamıştır. Bilgiyi ihtiyatla değerlendirin.',
        reason,
        verified: false,
      };
    });
}

function normalizeRecommendedActions(actions) {
  return ensureArray(actions)
    .filter((a) => a && typeof a.action === 'string' && a.action.trim())
    .map((a) => {
      const priority = VALID_PRIORITIES.has(a.priority) ? a.priority : 'Monitoring';
      return { priority, action: a.action.trim() };
    });
}

function normalizeIncidentSummary(summary) {
  if (typeof summary === 'string' && summary.trim()) return summary.trim();
  throw new AppError('AI_INVALID_OUTPUT', 'AI yanıtında geçerli bir olay özeti (incidentSummary) bulunamadı.', 502);
}

/**
 * Bir olay metnini analiz eder: IOC çıkarımı yapar, AI'yı çağırır,
 * sonucu doğrulayıp normalize eder, MITRE tekniklerini yerel katalogla
 * karşılaştırır ve sonucu veritabanına kaydeder.
 */
export async function analyzeIncident(content) {
  const extractedIOCs = extractIOCs(content);

  const aiResult = await analyzeIncidentWithAI(content, extractedIOCs);

  if (!aiResult || typeof aiResult !== 'object') {
    throw new AppError('AI_INVALID_OUTPUT', 'AI servisinden geçerli bir analiz sonucu alınamadı.', 502);
  }

  const incidentSummary = normalizeIncidentSummary(aiResult.incidentSummary);
  const riskLevel = normalizeRiskLevel(aiResult.riskLevel);
  const attackType = normalizeAttackType(aiResult.attackType);
  const iocs = mergeIOCs(extractedIOCs, aiResult.iocs);
  const mitreTechniques = normalizeMitreTechniques(aiResult.mitreTechniques);
  const recommendedActions = normalizeRecommendedActions(aiResult.recommendedActions);

  const analysis = {
    createdAt: new Date().toISOString(),
    incidentSummary,
    riskLevel,
    attackType,
    iocs,
    mitreTechniques,
    recommendedActions,
  };

  const saved = analysisRepository.insertAnalysis({
    inputContent: content,
    incidentSummary,
    riskLevel,
    primaryAttackType: attackType.primary,
    resultJson: JSON.stringify(analysis),
  });

  return {
    id: saved.id,
    ...analysis,
    feedback: null,
  };
}

export default { analyzeIncident };
