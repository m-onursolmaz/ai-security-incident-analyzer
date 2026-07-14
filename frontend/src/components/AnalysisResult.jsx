import { useState } from 'react';
import RiskBadge from './RiskBadge.jsx';
import IOCList from './IOCList.jsx';
import MitreMapping from './MitreMapping.jsx';
import RecommendedActions from './RecommendedActions.jsx';
import FeedbackButtons from './FeedbackButtons.jsx';
import ReportDownloadModal from './ReportDownloadModal.jsx';
// NOT: Eski frontend tabanlı PDF/Markdown üretim akışı (utils/reportGenerator.js,
// utils/pdfFonts.js) artık kullanılmıyor; tam önerilen aksiyonlar (recommendedActions)
// normal API cevabında bulunmadığından raporlar artık backend'de, e-posta
// doğrulaması sonrası üretilir (bkz. ReportDownloadModal.jsx, services/api.js).

function AnalysisResult({ analysis, originalContent }) {
  const [reportModalType, setReportModalType] = useState(null); // 'pdf' | 'markdown' | null

  if (!analysis) return null;

  const isHighSeverity = analysis.riskLevel === 'High' || analysis.riskLevel === 'Critical';
  const hiddenCount = analysis.hiddenRecommendedActionsCount ?? 0;

  return (
    <div className="analysis-result">
      <section className={`card summary-card ${isHighSeverity ? 'summary-card--severe' : ''}`}>
        <div className="card__header card__header--with-action">
          <h2>Olay Özeti (Incident Summary)</h2>
          <RiskBadge level={analysis.riskLevel} />
        </div>
        <p className="summary-card__text">{analysis.incidentSummary}</p>

        <div className="attack-type">
          <h3>Saldırı Türü (Attack Type)</h3>
          <p>
            <strong>{analysis.attackType?.primary}</strong>
            {analysis.attackType?.additional?.length > 0 && (
              <span className="attack-type__additional"> — {analysis.attackType.additional.join(', ')}</span>
            )}
          </p>
        </div>
      </section>

      <IOCList iocs={analysis.iocs} />

      <MitreMapping techniques={analysis.mitreTechniques} />

      <RecommendedActions actions={analysis.recommendedActions} hiddenCount={hiddenCount} />

      <section className="card report-actions" aria-label="Rapor İndir">
        <div className="card__header">
          <h2>Rapor (Report)</h2>
        </div>
        <div className="report-actions__buttons">
          <button type="button" className="btn btn--secondary" onClick={() => setReportModalType('markdown')}>
            Markdown İndir
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => setReportModalType('pdf')}>
            PDF İndir
          </button>
        </div>

        <FeedbackButtons analysisId={analysis.id} initialFeedback={analysis.feedback ?? null} />
      </section>

      <ReportDownloadModal
        isOpen={reportModalType !== null}
        reportType={reportModalType}
        analysisId={analysis.id}
        onClose={() => setReportModalType(null)}
      />
    </div>
  );
}

export default AnalysisResult;
