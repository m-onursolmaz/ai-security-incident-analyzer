import { useEffect, useState } from 'react';
import { fetchAnalyses, fetchAnalysisById, deleteAnalysis } from '../services/api.js';
import { RISK_LEVEL_LABELS } from '../utils/labels.js';

function formatDate(isoString) {
  try {
    return new Date(isoString).toLocaleString('tr-TR');
  } catch {
    return isoString;
  }
}

function AnalysisHistory({ isOpen, onClose, onSelect }) {
  const [analyses, setAnalyses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const loadHistory = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAnalyses();
      setAnalyses(data.analyses || []);
    } catch (err) {
      setError(err.message || 'Analiz geçmişi yüklenemedi.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) loadHistory();
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSelect = async (id) => {
    try {
      const full = await fetchAnalysisById(id);
      onSelect(full);
      onClose();
    } catch (err) {
      setError(err.message || 'Analiz yüklenemedi.');
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();
    try {
      await deleteAnalysis(id);
      setAnalyses((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err.message || 'Analiz silinemedi.');
    }
  };

  return (
    <div className="history-drawer-overlay" onClick={onClose}>
      <aside className="history-drawer" onClick={(e) => e.stopPropagation()} aria-label="Analiz Geçmişi">
        <div className="history-drawer__header">
          <h2>Analiz Geçmişi (Analysis History)</h2>
          <button type="button" className="btn btn--ghost" onClick={onClose} aria-label="Kapat">
            ×
          </button>
        </div>

        {loading && <p className="empty-hint">Yükleniyor...</p>}
        {error && <p className="error-message">{error}</p>}
        {!loading && analyses.length === 0 && !error && (
          <p className="empty-hint">Henüz kaydedilmiş bir analiz bulunmuyor.</p>
        )}

        <ul className="history-list">
          {analyses.map((item) => (
            <li
              key={item.id}
              className="history-item"
              onClick={() => handleSelect(item.id)}
              role="button"
              tabIndex={0}
            >
              <div className="history-item__top">
                <span className={`risk-dot risk-dot--${item.riskLevel?.toLowerCase()}`} aria-hidden="true" />
                <span className="history-item__risk">
                  {RISK_LEVEL_LABELS[item.riskLevel] || item.riskLevel}
                </span>
                <span className="history-item__date">{formatDate(item.createdAt)}</span>
              </div>
              <p className="history-item__summary">{item.incidentSummary}</p>
              <div className="history-item__bottom">
                <span className="history-item__attack">{item.primaryAttackType}</span>
                {item.feedback !== null && (
                  <span className="history-item__feedback">
                    Geri bildirim: {item.feedback ? 'Evet' : 'Hayır'}
                  </span>
                )}
                <button
                  type="button"
                  className="btn btn--ghost btn--sm history-item__delete"
                  onClick={(e) => handleDelete(item.id, e)}
                >
                  Sil
                </button>
              </div>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

export default AnalysisHistory;
