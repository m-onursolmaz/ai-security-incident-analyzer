import { useState } from 'react';
import { downloadPdfReport, downloadMarkdownReport } from '../services/api.js';
import { triggerBlobDownload } from '../utils/downloadBlob.js';

const REPORT_TYPE_LABELS = {
  pdf: 'PDF Raporu',
  markdown: 'Markdown Raporu',
};

function validateEmailClientSide(rawEmail) {
  const email = rawEmail.trim();
  if (!email) return 'E-posta adresi boş bırakılamaz.';
  if (email.length > 254) return 'E-posta adresi çok uzun (maksimum 254 karakter).';
  const atCount = (email.match(/@/g) || []).length;
  if (atCount !== 1) return 'E-posta adresi geçerli değil (tek bir "@" içermelidir).';
  const [localPart, domainPart] = email.split('@');
  if (!localPart) return 'E-posta adresinin kullanıcı adı bölümü eksik.';
  if (!domainPart || !domainPart.includes('.')) return 'E-posta adresinin domain bölümü geçerli değil.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Geçerli bir e-posta adresi girin.';
  return '';
}

/**
 * PDF ve Markdown indirme için ortak e-posta giriş modalı. `reportType`
 * ('pdf' | 'markdown') hangi rapor türünün isteneceğini güvenli biçimde takip
 * eder; gerçek dosya backend tarafından üretilir, frontend yalnızca blob'u indirir.
 */
function ReportDownloadModal({ isOpen, reportType, analysisId, onClose }) {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen || !reportType) return null;

  const reportLabel = REPORT_TYPE_LABELS[reportType] || 'Rapor';

  const handleClose = () => {
    if (isSubmitting) return;
    setEmail('');
    setError('');
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationError = validateEmailClientSide(email);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      const downloadFn = reportType === 'pdf' ? downloadPdfReport : downloadMarkdownReport;
      const { blob, filename } = await downloadFn(analysisId, email.trim());
      triggerBlobDownload(blob, filename);
      setEmail('');
      onClose();
    } catch (err) {
      setError(err.message || 'Rapor indirilemedi. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={handleClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="report-modal-title">Raporu İndir</h2>
        <p className="modal__description">Tam analiz raporunu indirmek için geçerli bir e-posta adresi girin.</p>
        <p className="modal__report-type">
          Seçilen rapor türü: <strong>{reportLabel}</strong>
        </p>

        <form onSubmit={handleSubmit} noValidate>
          <label className="modal__label" htmlFor="report-email-input">
            E-posta Adresi
          </label>
          <input
            id="report-email-input"
            type="email"
            autoComplete="email"
            maxLength={254}
            className="modal__input"
            placeholder="ornek@sirket.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={isSubmitting}
          />

          {error && (
            <p className="modal__error" role="alert">
              {error}
            </p>
          )}

          {isSubmitting && <p className="modal__loading">Rapor hazırlanıyor...</p>}

          <div className="modal__actions">
            <button type="button" className="btn btn--secondary" onClick={handleClose} disabled={isSubmitting}>
              Vazgeç
            </button>
            <button type="submit" className="btn btn--primary" disabled={isSubmitting}>
              {isSubmitting ? 'İndiriliyor...' : 'İndir'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReportDownloadModal;
