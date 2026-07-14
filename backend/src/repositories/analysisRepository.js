import db from './db.js';
import config from '../config/index.js';

const insertStmt = db.prepare(`
  INSERT INTO analyses (input_content, incident_summary, risk_level, primary_attack_type, result_json, feedback, created_at)
  VALUES (@inputContent, @incidentSummary, @riskLevel, @primaryAttackType, @resultJson, NULL, @createdAt)
`);

const pruneStmt = db.prepare(`
  DELETE FROM analyses
  WHERE id NOT IN (
    SELECT id FROM analyses ORDER BY datetime(created_at) DESC, id DESC LIMIT ?
  )
`);

const listStmt = db.prepare(`
  SELECT id, incident_summary, risk_level, primary_attack_type, feedback, created_at
  FROM analyses
  ORDER BY datetime(created_at) DESC, id DESC
  LIMIT ?
`);

const getByIdStmt = db.prepare(`SELECT * FROM analyses WHERE id = ?`);

const deleteStmt = db.prepare(`DELETE FROM analyses WHERE id = ?`);

const updateFeedbackStmt = db.prepare(`UPDATE analyses SET feedback = ? WHERE id = ?`);

/**
 * Yeni bir analiz kaydı ekler ve toplam kayıt sayısı sınırı aşarsa en eski
 * kayıtları otomatik olarak siler.
 */
export function insertAnalysis({ inputContent, incidentSummary, riskLevel, primaryAttackType, resultJson }) {
  const createdAt = new Date().toISOString();
  const info = insertStmt.run({
    inputContent,
    incidentSummary,
    riskLevel,
    primaryAttackType,
    resultJson,
    createdAt,
  });
  pruneStmt.run(config.maxHistoryRecords);
  return { id: info.lastInsertRowid, createdAt };
}

export function getRecentAnalyses(limit = config.maxHistoryRecords) {
  return listStmt.all(limit).map(mapListRow);
}

export function getAnalysisById(id) {
  const row = getByIdStmt.get(id);
  if (!row) return null;
  return mapDetailRow(row);
}

export function deleteAnalysis(id) {
  const info = deleteStmt.run(id);
  return info.changes > 0;
}

export function updateFeedback(id, helpful) {
  const info = updateFeedbackStmt.run(helpful ? 1 : 0, id);
  return info.changes > 0;
}

function mapListRow(row) {
  return {
    id: row.id,
    incidentSummary: row.incident_summary,
    riskLevel: row.risk_level,
    primaryAttackType: row.primary_attack_type,
    createdAt: row.created_at,
    feedback: feedbackToBoolean(row.feedback),
  };
}

function mapDetailRow(row) {
  const parsedResult = JSON.parse(row.result_json);
  return {
    id: row.id,
    inputContent: row.input_content,
    createdAt: row.created_at,
    feedback: feedbackToBoolean(row.feedback),
    ...parsedResult,
  };
}

function feedbackToBoolean(value) {
  if (value === null || value === undefined) return null;
  return value === 1;
}

export default {
  insertAnalysis,
  getRecentAnalyses,
  getAnalysisById,
  deleteAnalysis,
  updateFeedback,
};
