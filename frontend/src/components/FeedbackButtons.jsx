import { useState } from 'react';
import { sendFeedback } from '../services/api.js';

function FeedbackButtons({ analysisId, initialFeedback = null }) {
  const [feedback, setFeedback] = useState(initialFeedback);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleFeedback = async (helpful) => {
    if (submitting || !analysisId) return;
    setSubmitting(true);
    setError('');
    try {
      await sendFeedback(analysisId, helpful);
      setFeedback(helpful);
    } catch (err) {
      setError(err.message || 'Geri bildirim gönderilemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="feedback">
      <span className="feedback__question">AI doğru analiz yaptı mı?</span>
      <div className="feedback__buttons">
        <button
          type="button"
          className={`btn btn--sm ${feedback === true ? 'btn--primary' : 'btn--secondary'}`}
          onClick={() => handleFeedback(true)}
          disabled={submitting}
        >
          Evet
        </button>
        <button
          type="button"
          className={`btn btn--sm ${feedback === false ? 'btn--danger' : 'btn--secondary'}`}
          onClick={() => handleFeedback(false)}
          disabled={submitting}
        >
          Hayır
        </button>
      </div>
      {feedback !== null && <span className="feedback__status">Geri bildiriminiz kaydedildi.</span>}
      {error && <span className="feedback__error">{error}</span>}
    </div>
  );
}

export default FeedbackButtons;
