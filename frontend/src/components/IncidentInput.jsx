import { useRef, useState } from 'react';
import { EXAMPLE_INCIDENT } from '../utils/exampleIncident.js';
import { uploadLogFile } from '../services/api.js';

const MAX_LENGTH = 8000;
const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.txt', '.log'];

function hasAllowedExtension(filename) {
  const lower = String(filename || '').toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function IncidentInput({ value, onChange, onAnalyze, isAnalyzing }) {
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadInfo, setUploadInfo] = useState(null); // { filename, size }
  const [uploadMessage, setUploadMessage] = useState('');
  const [uploadError, setUploadError] = useState('');

  const remaining = MAX_LENGTH - value.length;
  const isOverLimit = remaining < 0;
  const isEmpty = value.trim().length === 0;

  const resetFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError('');
    setUploadMessage('');
    setUploadInfo(null);

    if (!hasAllowedExtension(file.name)) {
      setUploadError('Yalnızca .txt ve .log dosyaları yüklenebilir.');
      resetFileInput();
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setUploadError('Dosya boyutu 2 MB sınırını aşıyor.');
      resetFileInput();
      return;
    }

    setIsUploading(true);
    try {
      const result = await uploadLogFile(file);
      setUploadInfo({ filename: result.filename, size: result.size });

      // Mevcut metin varsa silmeden, anlaşılır bir ayırıcıyla sonuna eklenir.
      const separator = value.trim() ? '\n\n--- Yüklenen dosya içeriği ---\n\n' : '';
      onChange(`${value}${separator}${result.content}`);
      setUploadMessage('Dosya içeriği mevcut metnin sonuna eklendi.');
    } catch (err) {
      setUploadError(err.message || 'Dosya yüklenemedi.');
    } finally {
      setIsUploading(false);
      resetFileInput(); // aynı dosya tekrar seçilebilsin diye input sıfırlanır
    }
  };

  return (
    <section className="card incident-input" aria-label="Olay Verisi Girişi">
      <div className="card__header">
        <h2>Olay Verisi Girişi (Incident Data Input)</h2>
      </div>
      <p className="incident-input__hint">
        IP adresi, domain, URL, e-posta başlığı (email header), IOC listesi, sistem/güvenlik logu, alert
        açıklaması veya serbest metni tek bir alana birlikte yapıştırabilirsiniz.
      </p>
      <textarea
        className="incident-input__textarea"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Olay açıklamasını, log kayıtlarını, IP/domain/URL/e-posta bilgilerini buraya yapıştırın..."
        rows={12}
        maxLength={MAX_LENGTH + 500}
        disabled={isAnalyzing}
      />
      <div className={`incident-input__counter ${isOverLimit ? 'incident-input__counter--over' : ''}`}>
        {value.length} / {MAX_LENGTH} karakter
      </div>
      <div className="incident-input__actions">
        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => onChange(EXAMPLE_INCIDENT)}
          disabled={isAnalyzing}
        >
          Örnek Olay Yükle
        </button>
        <button type="button" className="btn btn--secondary" onClick={() => onChange('')} disabled={isAnalyzing}>
          Alanı Temizle
        </button>
        <label className="btn btn--secondary incident-input__file-btn">
          {isUploading ? 'Yükleniyor...' : 'TXT / LOG Dosyası Yükle'}
          <input
            ref={fileInputRef}
            type="file"
            accept=".txt,.log,text/plain"
            className="incident-input__file-input"
            onChange={handleFileChange}
            disabled={isAnalyzing || isUploading}
          />
        </label>
        <button
          type="button"
          className="btn btn--primary"
          onClick={onAnalyze}
          disabled={isAnalyzing || isEmpty || isOverLimit}
        >
          {isAnalyzing ? 'Analiz Ediliyor...' : 'Analyze Incident'}
        </button>
      </div>

      {uploadInfo && (
        <p className="incident-input__upload-info">
          Seçilen dosya: {uploadInfo.filename} ({formatFileSize(uploadInfo.size)})
        </p>
      )}
      {uploadMessage && <p className="incident-input__upload-success">{uploadMessage}</p>}
      {uploadError && (
        <p className="incident-input__upload-error" role="alert">
          {uploadError}
        </p>
      )}
    </section>
  );
}

export default IncidentInput;
