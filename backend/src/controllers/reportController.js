import AppError from '../utils/AppError.js';
import { validateIdParam } from '../utils/validators.js';
import * as analysisRepository from '../repositories/analysisRepository.js';
import * as reportDownloadRepository from '../repositories/reportDownloadRepository.js';
import { validateEmailForReport } from '../services/emailValidationService.js';
import { buildPdfBuffer, buildMarkdownReport, buildReportFileBaseName } from '../services/reportService.js';

function loadAnalysisOrFail(id) {
  const analysis = analysisRepository.getAnalysisById(id);
  if (!analysis) {
    throw new AppError('NOT_FOUND', `${id} kimlikli analiz bulunamadı.`, 404);
  }
  return analysis;
}

/**
 * POST /api/analyses/:id/report/pdf
 * Tam analiz sonucunu (tüm önerilen aksiyonlar dahil) backend tarafında,
 * Türkçe karakter destekli ve "onursolmaz" filigranlı bir PDF olarak üretir.
 * Tam analiz JSON'u hiçbir zaman frontend'e gönderilmez; yalnızca dosya
 * (binary) cevabı döner.
 */
export async function downloadPdfReport(req, res) {
  const id = validateIdParam(req.params.id);
  const analysis = loadAnalysisOrFail(id);
  const email = await validateEmailForReport(req.body?.email);

  const pdfBuffer = buildPdfBuffer(analysis, analysis.inputContent);
  const fileName = `${buildReportFileBaseName(analysis)}.pdf`;

  reportDownloadRepository.recordReportDownload(analysis.id, email, 'pdf');

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.status(200).send(pdfBuffer);
}

/**
 * POST /api/analyses/:id/report/markdown
 * Tam analiz sonucunu (tüm önerilen aksiyonlar dahil) backend tarafında,
 * UTF-8 Markdown olarak üretir (filigransız). Tam analiz JSON'u hiçbir zaman
 * frontend'e gönderilmez; yalnızca dosya (text) cevabı döner.
 */
export async function downloadMarkdownReport(req, res) {
  const id = validateIdParam(req.params.id);
  const analysis = loadAnalysisOrFail(id);
  const email = await validateEmailForReport(req.body?.email);

  const markdown = buildMarkdownReport(analysis, analysis.inputContent);
  const fileName = `${buildReportFileBaseName(analysis)}.md`;

  reportDownloadRepository.recordReportDownload(analysis.id, email, 'markdown');

  res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.status(200).send(Buffer.from(markdown, 'utf-8'));
}

export default { downloadPdfReport, downloadMarkdownReport };
