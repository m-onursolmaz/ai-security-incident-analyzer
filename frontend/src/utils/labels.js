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

export function guessHashAlgorithm(hash) {
  if (!/^[a-fA-F0-9]+$/.test(hash)) return 'Bilinmiyor';
  if (hash.length === 32) return 'MD5';
  if (hash.length === 40) return 'SHA-1';
  if (hash.length === 64) return 'SHA-256';
  return 'Bilinmiyor';
}

export default { RISK_LEVEL_LABELS, PRIORITY_LABELS, IOC_CATEGORY_LABELS, guessHashAlgorithm };
