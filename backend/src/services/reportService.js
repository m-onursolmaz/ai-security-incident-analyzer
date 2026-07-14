import { jsPDF } from 'jspdf';
import { RISK_LEVEL_LABELS, PRIORITY_LABELS, IOC_CATEGORY_LABELS } from '../config/reportLabels.js';
import { guessHashAlgorithm } from './iocExtractor.js';
import { registerTurkishFont } from '../utils/pdfFonts.js';
import { applyWatermark } from '../utils/pdfWatermark.js';

const REPORT_AUTHOR = 'onursolmaz';
const REPORT_CREATOR = 'AI Security Incident Analyzer - onursolmaz';

function formatDate(isoString) {
  try {
    return new Date(isoString).toLocaleString('tr-TR');
  } catch {
    return isoString;
  }
}

function buildFileBaseName(analysis) {
  const datePart = (analysis.createdAt || new Date().toISOString()).slice(0, 10);
  return `incident-report-${analysis.id ?? 'draft'}-${datePart}`;
}

function iocLines(iocs) {
  const lines = [];
  for (const [category, values] of Object.entries(iocs || {})) {
    if (!values || values.length === 0) continue;
    lines.push(`### ${IOC_CATEGORY_LABELS[category] || category}`);
    values.forEach((value) => {
      if (category === 'hashes') {
        lines.push(`- ${value} (${guessHashAlgorithm(value)})`);
      } else {
        lines.push(`- ${value}`);
      }
    });
    lines.push('');
  }
  return lines.length ? lines : ['Tespit edilen IOC bulunmamaktadır.'];
}

/**
 * Tam analiz nesnesinden (SQLite'taki result_json, tüm recommendedActions dahil)
 * UTF-8 Markdown raporu üretir. Filigran uygulanmaz.
 */
export function buildMarkdownReport(analysis, originalContent) {
  const lines = [];
  lines.push(`# AI Security Incident Analyzer - Olay Raporu`);
  lines.push('');
  lines.push(`**Analiz Tarihi:** ${formatDate(analysis.createdAt)}`);
  lines.push(`**Risk Seviyesi:** ${RISK_LEVEL_LABELS[analysis.riskLevel] || analysis.riskLevel} (${analysis.riskLevel})`);
  lines.push('');
  lines.push('## Olay Özeti (Incident Summary)');
  lines.push(analysis.incidentSummary || '-');
  lines.push('');
  lines.push('## Saldırı Türü (Attack Type)');
  lines.push(`**Ana tür:** ${analysis.attackType?.primary || '-'}`);
  if (analysis.attackType?.additional?.length) {
    lines.push(`**Ek türler:** ${analysis.attackType.additional.join(', ')}`);
  }
  lines.push('');
  lines.push('## IOC Özeti (IOC Summary)');
  lines.push(...iocLines(analysis.iocs));
  lines.push('## MITRE ATT&CK Eşleştirmesi (MITRE ATT&CK Mapping)');
  if (analysis.mitreTechniques?.length) {
    analysis.mitreTechniques.forEach((t) => {
      lines.push(`### ${t.id} - ${t.name}${t.verified ? '' : ' (Doğrulanmamış / Unverified)'}`);
      lines.push(`${t.description}`);
      lines.push(`_Neden ilişkilendirildi:_ ${t.reason}`);
      lines.push('');
    });
  } else {
    lines.push('Eşleşen MITRE tekniği bulunmamaktadır.');
    lines.push('');
  }
  lines.push('## Önerilen Aksiyonlar (Recommended Actions)');
  if (analysis.recommendedActions?.length) {
    analysis.recommendedActions.forEach((a, i) => {
      lines.push(`${i + 1}. **[${PRIORITY_LABELS[a.priority] || a.priority}]** ${a.action}`);
    });
  } else {
    lines.push('Öneri bulunmamaktadır.');
  }

  if (analysis.analystQuestions?.length) {
    lines.push('');
    lines.push('## Analist Soruları');
    analysis.analystQuestions.forEach((q, i) => lines.push(`${i + 1}. ${q}`));
  }

  if (analysis.timeline?.length) {
    lines.push('');
    lines.push('## Zaman Çizelgesi (Timeline)');
    analysis.timeline.forEach((t) => {
      const label = t.time || t.timestamp || '';
      const desc = t.event || t.description || String(t);
      lines.push(`- ${label ? `**${label}** — ` : ''}${desc}`);
    });
  }

  lines.push('');
  lines.push('## Orijinal Olay Metni');
  lines.push('```');
  lines.push(originalContent || '-');
  lines.push('```');
  lines.push('');
  lines.push('---');
  lines.push('_AI Security Incident Analyzer tarafından oluşturulmuştur._');

  return lines.join('\n');
}

/**
 * Tam analiz nesnesinden, Türkçe karakter destekli gömülü font ve her sayfada
 * "onursolmaz" filigranı içeren bir PDF Buffer'ı üretir.
 */
export function buildPdfBuffer(analysis, originalContent) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const fontFamily = registerTurkishFont(doc);

  doc.setProperties({
    title: `AI Security Incident Analyzer - Olay Raporu #${analysis.id ?? ''}`,
    author: REPORT_AUTHOR,
    creator: REPORT_CREATOR,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const maxWidth = pageWidth - marginX * 2;
  let y = 56;

  // İlk sayfanın filigranı; içerik bundan sonra yazılacağı için arka planda kalır.
  applyWatermark(doc, fontFamily);

  const ensureSpace = (lineHeight) => {
    if (y + lineHeight > pageHeight - 48) {
      doc.addPage();
      applyWatermark(doc, fontFamily);
      y = 56;
    }
  };

  const writeHeading = (text) => {
    ensureSpace(26);
    doc.setFont(fontFamily, 'bold');
    doc.setFontSize(14);
    doc.text(text, marginX, y);
    y += 20;
    doc.setFont(fontFamily, 'normal');
    doc.setFontSize(10.5);
  };

  const writeParagraph = (text, options = {}) => {
    const { bold = false } = options;
    doc.setFont(fontFamily, bold ? 'bold' : 'normal');
    const safeText = String(text ?? '-');
    const wrapped = doc.splitTextToSize(safeText, maxWidth);
    wrapped.forEach((line) => {
      ensureSpace(15);
      doc.text(line, marginX, y);
      y += 15;
    });
    doc.setFont(fontFamily, 'normal');
  };

  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(18);
  doc.text('AI Security Incident Analyzer', marginX, y);
  y += 22;
  doc.setFontSize(12);
  doc.text('Olay Raporu', marginX, y);
  y += 26;
  doc.setFont(fontFamily, 'normal');
  doc.setFontSize(10.5);

  writeParagraph(`Analiz Tarihi: ${formatDate(analysis.createdAt)}`);
  writeParagraph(
    `Risk Seviyesi: ${RISK_LEVEL_LABELS[analysis.riskLevel] || analysis.riskLevel} (${analysis.riskLevel})`,
    { bold: true }
  );
  y += 6;

  writeHeading('Olay Özeti (Incident Summary)');
  writeParagraph(analysis.incidentSummary);
  y += 6;

  writeHeading('Saldırı Türü (Attack Type)');
  writeParagraph(`Ana tür: ${analysis.attackType?.primary || '-'}`);
  if (analysis.attackType?.additional?.length) {
    writeParagraph(`Ek türler: ${analysis.attackType.additional.join(', ')}`);
  }
  y += 6;

  writeHeading('IOC Özeti (IOC Summary)');
  const iocs = analysis.iocs || {};
  const hasAnyIOC = Object.values(iocs).some((v) => v && v.length);
  if (!hasAnyIOC) {
    writeParagraph('Tespit edilen IOC bulunmamaktadır.');
  } else {
    for (const [category, values] of Object.entries(iocs)) {
      if (!values || values.length === 0) continue;
      writeParagraph(`${IOC_CATEGORY_LABELS[category] || category}:`, { bold: true });
      values.forEach((value) => {
        const suffix = category === 'hashes' ? ` (${guessHashAlgorithm(value)})` : '';
        writeParagraph(`- ${value}${suffix}`);
      });
    }
  }
  y += 6;

  writeHeading('MITRE ATT&CK Eşleştirmesi (MITRE ATT&CK Mapping)');
  if (analysis.mitreTechniques?.length) {
    analysis.mitreTechniques.forEach((t) => {
      writeParagraph(`${t.id} - ${t.name}${t.verified ? '' : ' (Doğrulanmamış / Unverified)'}`, { bold: true });
      writeParagraph(t.description);
      writeParagraph(`Neden ilişkilendirildi: ${t.reason}`);
      y += 4;
    });
  } else {
    writeParagraph('Eşleşen MITRE tekniği bulunmamaktadır.');
  }
  y += 6;

  writeHeading('Önerilen Aksiyonlar (Recommended Actions)');
  if (analysis.recommendedActions?.length) {
    analysis.recommendedActions.forEach((a, i) => {
      writeParagraph(`${i + 1}. [${PRIORITY_LABELS[a.priority] || a.priority}] ${a.action}`);
    });
  } else {
    writeParagraph('Öneri bulunmamaktadır.');
  }
  y += 6;

  if (analysis.analystQuestions?.length) {
    writeHeading('Analist Soruları');
    analysis.analystQuestions.forEach((q, i) => writeParagraph(`${i + 1}. ${q}`));
    y += 6;
  }

  if (analysis.timeline?.length) {
    writeHeading('Zaman Çizelgesi (Timeline)');
    analysis.timeline.forEach((t) => {
      const label = t.time || t.timestamp || '';
      const desc = t.event || t.description || String(t);
      writeParagraph(`${label ? `${label} — ` : ''}${desc}`);
    });
    y += 6;
  }

  writeHeading('Orijinal Olay Metni');
  writeParagraph(originalContent);

  const arrayBuffer = doc.output('arraybuffer');
  return Buffer.from(arrayBuffer);
}

export function buildReportFileBaseName(analysis) {
  return buildFileBaseName(analysis);
}

export default { buildMarkdownReport, buildPdfBuffer, buildReportFileBaseName };
