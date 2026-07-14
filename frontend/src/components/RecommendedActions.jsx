import { PRIORITY_LABELS } from '../utils/labels.js';

const PRIORITY_CLASS_MAP = {
  Immediate: 'priority-tag priority-tag--immediate',
  'Short-term': 'priority-tag priority-tag--short-term',
  Monitoring: 'priority-tag priority-tag--monitoring',
};

function LockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="12" cy="16" r="1.6" fill="currentColor" />
    </svg>
  );
}

/**
 * Backend, normal API cevaplarında yalnızca ilk önerilen aksiyonu gönderir
 * (bkz. backend/src/utils/sanitizeAnalysis.js); ikinci ve sonraki önerilerin
 * gerçek metinleri bu bileşene hiçbir zaman ulaşmaz. Aşağıdaki "skeleton"
 * satırları tamamen görsel placeholder'dır — sabit genişliklerle çizilir,
 * herhangi bir gerçek veriden türetilmez.
 */
function RecommendedActions({ actions, hiddenCount = 0 }) {
  return (
    <section className="card" aria-label="Önerilen Aksiyonlar">
      <div className="card__header">
        <h2>Önerilen Aksiyonlar (Recommended Actions)</h2>
      </div>

      {!actions || actions.length === 0 ? (
        <p className="empty-hint">Öneri bulunmamaktadır.</p>
      ) : (
        <ol className="actions-list">
          {actions.map((a, index) => (
            <li className="actions-list__item" key={`${a.priority}-${index}`}>
              <span className={PRIORITY_CLASS_MAP[a.priority] || 'priority-tag'}>
                {PRIORITY_LABELS[a.priority] || a.priority}
              </span>
              <span className="actions-list__text">{a.action}</span>
            </li>
          ))}
        </ol>
      )}

      {hiddenCount > 0 && (
        <>
          <div className="actions-locked">
            <div className="actions-locked__skeletons" aria-hidden="true">
              <div className="actions-locked__row">
                <span className="actions-locked__pill" />
                <span className="actions-locked__skeleton-line actions-locked__skeleton-line--long" />
              </div>
              <div className="actions-locked__row">
                <span className="actions-locked__pill" />
                <span className="actions-locked__skeleton-line actions-locked__skeleton-line--medium" />
              </div>
              <div className="actions-locked__row">
                <span className="actions-locked__pill" />
                <span className="actions-locked__skeleton-line actions-locked__skeleton-line--short" />
              </div>
            </div>
            <div className="actions-locked__overlay" aria-hidden="true" />
            <div className="actions-locked__center">
              <LockIcon />
              <span className="actions-locked__center-text">Tam önerileri raporda görüntüle</span>
            </div>
          </div>
          <p className="actions-locked__caption">
            {hiddenCount} ek müdahale önerisi PDF ve Markdown raporlarında yer almaktadır.
          </p>
        </>
      )}
    </section>
  );
}

export default RecommendedActions;
