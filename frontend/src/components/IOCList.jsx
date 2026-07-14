import { useState } from 'react';
import { IOC_CATEGORY_LABELS, guessHashAlgorithm } from '../utils/labels.js';

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function CopyButton({ value, label }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const success = await copyToClipboard(value);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    }
  };

  return (
    <button type="button" className="copy-btn" onClick={handleCopy} aria-label={label}>
      {copied ? 'Kopyalandı' : 'Kopyala'}
    </button>
  );
}

function CopyAllButton({ values }) {
  const [status, setStatus] = useState('idle'); // idle | copied | error

  const handleCopyAll = async () => {
    const success = await copyToClipboard(values.join('\n'));
    setStatus(success ? 'copied' : 'error');
    setTimeout(() => setStatus('idle'), 2000);
  };

  return (
    <div className="copy-all">
      <button type="button" className="btn btn--secondary btn--sm" onClick={handleCopyAll}>
        {status === 'copied' ? "Tüm IOC'ler Kopyalandı" : "Tüm IOC'leri Kopyala"}
      </button>
      {status === 'error' && (
        <span className="copy-all__error" role="alert">
          Kopyalama başarısız oldu. Tarayıcı izinlerini kontrol edin.
        </span>
      )}
    </div>
  );
}

function IOCList({ iocs }) {
  const categories = Object.entries(iocs || {}).filter(([, values]) => values && values.length > 0);
  const allValues = categories.flatMap(([, values]) => values);

  if (categories.length === 0) {
    return (
      <section className="card" aria-label="IOC Özeti">
        <div className="card__header">
          <h2>IOC Özeti (IOC Summary)</h2>
        </div>
        <p className="empty-hint">Bu olayda tespit edilen bir IOC bulunmamaktadır.</p>
      </section>
    );
  }

  return (
    <section className="card" aria-label="IOC Özeti">
      <div className="card__header card__header--with-action">
        <h2>IOC Özeti (IOC Summary)</h2>
        <CopyAllButton values={allValues} />
      </div>

      <div className="ioc-list">
        {categories.map(([category, values]) => (
          <div className="ioc-group" key={category}>
            <h3 className="ioc-group__title">
              {IOC_CATEGORY_LABELS[category] || category} ({values.length})
            </h3>
            <ul className="ioc-group__items">
              {values.map((value) => (
                <li className="ioc-item" key={value}>
                  <span className="ioc-item__value">{value}</span>
                  {category === 'hashes' && (
                    <span className="ioc-item__meta">{guessHashAlgorithm(value)}</span>
                  )}
                  <CopyButton value={value} label={`${value} değerini kopyala`} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export default IOCList;
