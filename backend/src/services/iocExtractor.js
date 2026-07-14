/**
 * Kural tabanlı IOC (Indicator of Compromise) çıkarım servisi.
 * AI çağrısından önce çalışır; sonucu hem AI promptuna hem de
 * nihai birleştirilmiş IOC listesine katkı sağlar.
 */

const IPV4_REGEX =
  /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g;

// Basitleştirilmiş fakat pratikte iyi çalışan bir IPv6 adayı deseni.
const IPV6_CANDIDATE_REGEX =
  /\b(?:[0-9a-fA-F]{1,4}:){2,7}[0-9a-fA-F]{0,4}\b|\b::(?:[0-9a-fA-F]{1,4}:){0,6}[0-9a-fA-F]{1,4}\b/g;

const URL_REGEX = /\bhttps?:\/\/[^\s"'<>()[\]]+/gi;

const EMAIL_REGEX = /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}\b/g;

const DOMAIN_REGEX =
  /\b(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}\b/g;

const SHA256_REGEX = /\b[a-fA-F0-9]{64}\b/g;
const SHA1_REGEX = /\b[a-fA-F0-9]{40}\b/g;
const MD5_REGEX = /\b[a-fA-F0-9]{32}\b/g;

const CVE_REGEX = /\bCVE-\d{4}-\d{4,7}\b/gi;

// Yaygın jenerik TLD'ler (kullanıcı adı/iç sistem değerlerini domain sanmayı önlemek için).
// 2 harfli sonlar (tr, uk, de, ...) ayrıca ülke kodu TLD'si (ccTLD) olarak kabul edilir.
const GENERIC_TLDS = new Set([
  'com', 'net', 'org', 'io', 'dev', 'co', 'edu', 'gov', 'mil', 'info', 'biz',
  'app', 'ai', 'xyz', 'tech', 'online', 'site', 'store', 'cloud', 'name',
  'pro', 'me', 'tv', 'int', 'coop', 'museum', 'travel', 'jobs', 'mobi', 'asia',
]);

/**
 * Bir domain adayının son etiketinin (TLD) geçerli görünüp görünmediğini kontrol eder.
 * "b.demir", "admin.local" gibi kullanıcı adı/iç sistem değerlerini eler; buna karşın
 * "example.com", "example.com.tr" gibi gerçek domainleri kabul eder.
 */
function hasValidTld(domain) {
  const labels = domain.split('.');
  if (labels.length < 2) return false;
  const lastLabel = labels[labels.length - 1];
  if (!/^[a-zA-Z]{2,63}$/.test(lastLabel)) return false;
  if (lastLabel.length === 2) return true; // ccTLD (tr, uk, de, ...)
  return GENERIC_TLDS.has(lastLabel.toLowerCase());
}

// IPv4 gibi görünen ancak zaman damgası olan değerleri (örn. saat: 12.30.45 gibi
// nadir kullanımları) ayıklamaya yardımcı olur; burada asıl amaç dörtten fazla
// nokta ayracı olan sürüm numaralarını (örn. 1.2.3.4.5) elemektir.
function isLikelyVersionString(match, fullText) {
  const index = fullText.indexOf(match);
  if (index === -1) return false;
  const before = fullText[index - 1];
  const after = fullText[index + match.length];
  // "v1.2.3.4" gibi bir sürüm önekinden hemen sonra geliyorsa yine de IP olarak kabul ediyoruz,
  // yalnızca bitişik ekstra nokta/basamak varsa (5. oktet) reddet.
  if (after === '.' && /\d/.test(fullText[index + match.length + 1] || '')) return true;
  if (before === '.' && /\d/.test(fullText[index - 2] || '')) return true;
  return false;
}

function isValidIPv4(value) {
  const parts = value.split('.');
  if (parts.length !== 4) return false;
  return parts.every((part) => {
    if (!/^\d{1,3}$/.test(part)) return false;
    if (part.length > 1 && part.startsWith('0')) return false; // "01" gibi baştan sıfırlı oktetleri reddet
    const num = Number(part);
    return num >= 0 && num <= 255;
  });
}

function isValidIPv6(value) {
  if (!value.includes(':')) return false;
  if (value.split('::').length > 2) return false;
  const doubleColonCount = (value.match(/::/g) || []).length;
  const groups = value.split(':').filter((g, i, arr) => !(g === '' && (i === 0 || i === arr.length - 1)));
  const nonEmptyGroups = value.replace('::', ':').split(':').filter(Boolean);
  if (nonEmptyGroups.length === 0) return false;
  if (doubleColonCount === 0 && nonEmptyGroups.length !== 8) return false;
  if (doubleColonCount > 0 && nonEmptyGroups.length >= 8) return false;
  return nonEmptyGroups.every((g) => /^[0-9a-fA-F]{1,4}$/.test(g));
}

function extractDomainFromUrl(rawUrl) {
  try {
    const url = new URL(rawUrl);
    return url.hostname.toLowerCase();
  } catch {
    return null;
  }
}

function trimTrailingPunctuation(value) {
  return value.replace(/[.,;:!?)\]}'"]+$/g, '');
}

function normalizeDomain(domain) {
  return domain.trim().toLowerCase().replace(/\.$/, '');
}

/**
 * Metinden IOC'leri çıkarır. Aynı IOC birden fazla geçse dahi tek kez döner.
 * Localhost ve özel/private IP adresleri kullanıcı isteğine göre FİLTRELENMEZ.
 */
export function extractIOCs(rawText) {
  const text = typeof rawText === 'string' ? rawText : '';

  const ips = new Set();
  const domains = new Set();
  const urls = new Set();
  const emails = new Set();
  const hashes = new Set();
  const cves = new Set();

  // --- IPv4 ---
  for (const match of text.match(IPV4_REGEX) || []) {
    if (isLikelyVersionString(match, text)) continue;
    if (isValidIPv4(match)) ips.add(match);
  }

  // --- IPv6 ---
  for (const match of text.match(IPV6_CANDIDATE_REGEX) || []) {
    const cleaned = trimTrailingPunctuation(match);
    if (isValidIPv6(cleaned)) ips.add(cleaned);
  }

  // --- URL ---
  for (const rawMatch of text.match(URL_REGEX) || []) {
    const cleaned = trimTrailingPunctuation(rawMatch);
    urls.add(cleaned);
    const domain = extractDomainFromUrl(cleaned);
    if (domain) domains.add(domain);
  }

  // --- Email ---
  for (const match of text.match(EMAIL_REGEX) || []) {
    emails.add(match.toLowerCase());
  }

  // --- Domain (URL/email içindeki domainler dahil, metinde serbest geçen domainler) ---
  // E-posta adresinin domain kısmı da (örn. test@example.com -> example.com) burada
  // yakalanır ve domains listesine eklenir; emails kategorisinden ayrıca da görünür.
  for (const rawMatch of text.match(DOMAIN_REGEX) || []) {
    const cleaned = normalizeDomain(trimTrailingPunctuation(rawMatch));
    if (!cleaned || !cleaned.includes('.')) continue;
    if (isValidIPv4(cleaned)) continue; // IP'yi domain sanma
    if (!hasValidTld(cleaned)) continue; // "b.demir", "admin.local" gibi geçersiz TLD'leri ele
    domains.add(cleaned);
  }

  // localhost, kullanıcı girdisinde geçiyorsa bir domain/host göstergesi olarak eklenir.
  if (/\blocalhost\b/i.test(text)) {
    domains.add('localhost');
  }

  // --- Hash'ler (uzundan kısaya, \b sınırları sayesinde çakışma yaşanmaz) ---
  for (const match of text.match(SHA256_REGEX) || []) hashes.add(match.toLowerCase());
  for (const match of text.match(SHA1_REGEX) || []) hashes.add(match.toLowerCase());
  for (const match of text.match(MD5_REGEX) || []) hashes.add(match.toLowerCase());

  // --- CVE ---
  for (const match of text.match(CVE_REGEX) || []) {
    cves.add(match.toUpperCase());
  }

  return {
    ips: [...ips],
    domains: [...domains],
    urls: [...urls],
    emails: [...emails],
    hashes: [...hashes],
    cves: [...cves],
  };
}

/**
 * Hash uzunluğuna göre algoritma tahmini (frontend gösterimi için backend'de de kullanılabilir).
 */
export function guessHashAlgorithm(hash) {
  if (!/^[a-fA-F0-9]+$/.test(hash)) return 'UNKNOWN';
  if (hash.length === 32) return 'MD5';
  if (hash.length === 40) return 'SHA-1';
  if (hash.length === 64) return 'SHA-256';
  return 'UNKNOWN';
}

const IOC_CATEGORIES = ['ips', 'domains', 'urls', 'emails', 'hashes', 'cves'];

/**
 * Backend'in kural tabanlı çıkardığı IOC'lerle AI'nın döndürdüğü IOC'leri
 * güvenli biçimde birleştirir, normalize eder ve tekrarları kaldırır.
 */
export function mergeIOCs(baseIOCs, aiIOCs) {
  const merged = {};

  for (const category of IOC_CATEGORIES) {
    const set = new Set();

    for (const value of baseIOCs?.[category] || []) {
      if (typeof value === 'string' && value.trim()) set.add(normalizeIOCValue(category, value));
    }

    for (const value of aiIOCs?.[category] || []) {
      if (typeof value === 'string' && value.trim()) set.add(normalizeIOCValue(category, value));
    }

    merged[category] = [...set].filter(Boolean);
  }

  return merged;
}

function normalizeIOCValue(category, value) {
  const trimmed = value.trim();
  switch (category) {
    case 'domains': {
      // AI'nın döndürdüğü domainler de aynı TLD doğrulamasından geçirilir; böylece
      // AI'nın "b.demir" gibi bir kullanıcı adını domain sanması da elenir.
      const normalized = normalizeDomain(trimmed);
      if (normalized === 'localhost') return normalized;
      return hasValidTld(normalized) ? normalized : null;
    }
    case 'emails':
    case 'hashes':
      return trimmed.toLowerCase();
    case 'cves':
      return trimmed.toUpperCase();
    default:
      return trimmed;
  }
}

export default {
  extractIOCs,
  mergeIOCs,
  guessHashAlgorithm,
};
