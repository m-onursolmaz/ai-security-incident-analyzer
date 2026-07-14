/**
 * Rapor (PDF/Markdown) üretiminde kullanılan Türkçe etiketler.
 * frontend/src/utils/labels.js ile aynı eşlemeleri kullanır.
 */
export const RISK_LEVEL_LABELS = {
  Low: 'Düşük',
  Medium: 'Orta',
  High: 'Yüksek',
  Critical: 'Kritik',
};

export const PRIORITY_LABELS = {
  Immediate: 'Acil (Immediate)',
  'Short-term': 'Kısa Vadeli (Short-term)',
  Monitoring: 'İzleme (Monitoring)',
};

export const IOC_CATEGORY_LABELS = {
  ips: 'IP Adresleri',
  domains: 'Domainler',
  urls: "URL'ler",
  emails: 'E-postalar',
  hashes: "Hash'ler",
  cves: 'CVE Numaraları',
};

export default { RISK_LEVEL_LABELS, PRIORITY_LABELS, IOC_CATEGORY_LABELS };
