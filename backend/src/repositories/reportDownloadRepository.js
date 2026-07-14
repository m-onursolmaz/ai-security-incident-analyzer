import db from './db.js';

const insertStmt = db.prepare(`
  INSERT INTO report_downloads (analysis_id, email, format, downloaded_at)
  VALUES (?, ?, ?, ?)
`);

/**
 * Rapor başarıyla üretilip indirme cevabı gönderilmeye başlandığında bir kayıt
 * ekler. Yalnızca başarılı, e-posta doğrulaması geçmiş istekler için çağrılır.
 */
export function recordReportDownload(analysisId, email, format) {
  const downloadedAt = new Date().toISOString();
  insertStmt.run(analysisId, email, format, downloadedAt);
  return { downloadedAt };
}

export default { recordReportDownload };
