import OpenAI from 'openai';
import config from '../config/index.js';
import AppError from '../utils/AppError.js';

let client = null;

function getClient() {
  if (!config.openaiApiKey) {
    throw new AppError(
      'AI_CONFIG_ERROR',
      'OpenAI API anahtarı yapılandırılmamış. Lütfen sunucu yöneticisiyle iletişime geçin (.env dosyasında OPENAI_API_KEY tanımlanmalı).',
      503
    );
  }
  if (!client) {
    client = new OpenAI({
      apiKey: config.openaiApiKey,
      timeout: config.openaiTimeoutMs,
      maxRetries: 1,
    });
  }
  return client;
}

const SYSTEM_PROMPT = `Sen bir Tier-1/Tier-2 SOC (Security Operations Center) analistine yardımcı olan bir güvenlik analiz asistanısın.

Kurallar:
- Yalnızca sana sağlanan olay verisini değerlendir; sağlanmayan bilgiyi varsayma.
- Kanıt bulunmayan iddiaları kesin gerçek gibi sunma; belirsiz durumları açıkça belirt.
- IOC (IP, domain, URL, e-posta, hash) değerleri uydurma; yalnızca olay metninde veya sağlanan çıkarılmış IOC listesinde geçen değerleri kullan.
- CVE numarası uydurma.
- MITRE ATT&CK Technique ID uydurma; yalnızca gerçekten var olduğunu bildiğin teknik ID'lerini kullan (sistem bu ID'leri ayrıca yerel bir katalogla doğrulayacaktır).
- Risk seviyesini yalnızca olay içindeki kanıtlara göre belirle.
- Olay yetersiz veya belirsizse bunu incidentSummary içinde açıkça belirt.
- incidentSummary alanı 3-5 cümle olmalı ve Türkçe yazılmalı.
- Tüm metin alanları (summary, description, reason, action) Türkçe olmalı.
- recommendedActions savunma ve olay müdahalesi (defense/incident response) odaklı olsun.
- Kötü amaçlı eylemlerin nasıl gerçekleştirileceğine dair saldırı talimatı, exploit kodu veya adım adım saldırı rehberi üretme.
- Çıktıyı yalnızca verilen JSON şemasına uygun biçimde üret, şema dışına çıkma.`;

const JSON_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    incidentSummary: { type: 'string' },
    riskLevel: { type: 'string', enum: ['Low', 'Medium', 'High', 'Critical'] },
    attackType: {
      type: 'object',
      additionalProperties: false,
      properties: {
        primary: { type: 'string' },
        additional: { type: 'array', items: { type: 'string' } },
      },
      required: ['primary', 'additional'],
    },
    iocs: {
      type: 'object',
      additionalProperties: false,
      properties: {
        ips: { type: 'array', items: { type: 'string' } },
        domains: { type: 'array', items: { type: 'string' } },
        urls: { type: 'array', items: { type: 'string' } },
        emails: { type: 'array', items: { type: 'string' } },
        hashes: { type: 'array', items: { type: 'string' } },
        cves: { type: 'array', items: { type: 'string' } },
      },
      required: ['ips', 'domains', 'urls', 'emails', 'hashes', 'cves'],
    },
    mitreTechniques: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          id: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          reason: { type: 'string' },
        },
        required: ['id', 'name', 'description', 'reason'],
      },
    },
    recommendedActions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          priority: { type: 'string', enum: ['Immediate', 'Short-term', 'Monitoring'] },
          action: { type: 'string' },
        },
        required: ['priority', 'action'],
      },
    },
  },
  required: ['incidentSummary', 'riskLevel', 'attackType', 'iocs', 'mitreTechniques', 'recommendedActions'],
};

function buildUserPrompt(content, extractedIOCs) {
  return `Aşağıda bir güvenlik olayı metni ve bu metinden kural tabanlı olarak önceden çıkarılmış IOC listesi bulunmaktadır. Bu bilgilere dayanarak analiz yap.

--- OLAY METNİ ---
${content}
--- OLAY METNİ SONU ---

--- ÖNCEDEN ÇIKARILMIŞ IOC LİSTESİ (referans amaçlı) ---
${JSON.stringify(extractedIOCs, null, 2)}
--- IOC LİSTESİ SONU ---

Bu bilgilere dayanarak belirlenen JSON şemasına uygun bir analiz üret.`;
}

/**
 * OpenAI Responses API'sini yapılandırılmış (structured) JSON çıktısıyla çağırır.
 * Hata durumlarını (eksik/geçersiz anahtar, rate limit, bağlantı, zaman aşımı, sunucu hatası)
 * anlamlı AppError'lara çevirir; asla sunucuyu çökertmez.
 */
export async function analyzeIncidentWithAI(content, extractedIOCs) {
  const openai = getClient();

  let response;
  try {
    response = await openai.responses.create({
      model: config.openaiModel,
      input: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: buildUserPrompt(content, extractedIOCs) },
      ],
      text: {
        format: {
          type: 'json_schema',
          name: 'incident_analysis',
          schema: JSON_SCHEMA,
          strict: true,
        },
      },
    });
  } catch (err) {
    throw mapOpenAIError(err);
  }

  const rawText = response.output_text;
  if (!rawText) {
    throw new AppError('AI_INVALID_OUTPUT', 'AI servisinden boş veya geçersiz bir yanıt alındı.', 502);
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new AppError('AI_INVALID_OUTPUT', 'AI servisinden gelen yanıt geçerli bir JSON değil.', 502);
  }

  return parsed;
}

/**
 * OpenAI 429 durum kodu birden fazla farklı senaryoyu kapsar (kota/bakiye
 * yetersizliği, gerçek istek hız limiti, diğer servis kısıtlamaları). Hata
 * gövdesindeki `code`/`type` alanlarını güvenli biçimde inceleyerek bunları
 * kullanıcıya anlamlı, ayrı mesajlarla ayırt eder.
 */
function mapRateLimitError(err) {
  const code = String(err?.code || err?.error?.code || '').toLowerCase();
  const type = String(err?.type || err?.error?.type || '').toLowerCase();

  if (code === 'insufficient_quota' || type === 'insufficient_quota') {
    return new AppError('AI_INSUFFICIENT_QUOTA', 'OpenAI API bakiyesi veya kullanım kotası yetersiz.', 429);
  }

  if (code === 'rate_limit_exceeded' || type === 'requests' || type === 'tokens') {
    return new AppError('AI_RATE_LIMIT', 'OpenAI API istek limiti aşıldı. Lütfen kısa bir süre sonra tekrar deneyin.', 429);
  }

  return new AppError('AI_RATE_LIMIT_OTHER', 'OpenAI servisine erişilirken bir hata oluştu.', 429);
}

function mapOpenAIError(err) {
  const status = err?.status;

  if (err instanceof OpenAI.AuthenticationError || status === 401) {
    return new AppError('AI_AUTH_ERROR', 'OpenAI API anahtarı geçersiz. Lütfen sunucu yapılandırmasını kontrol edin.', 401);
  }
  if (err instanceof OpenAI.RateLimitError || status === 429) {
    return mapRateLimitError(err);
  }
  if (err instanceof OpenAI.APIConnectionTimeoutError || err?.name === 'APIConnectionTimeoutError') {
    return new AppError('AI_TIMEOUT', 'AI servisine bağlanırken zaman aşımı oluştu.', 504);
  }
  if (err instanceof OpenAI.APIConnectionError) {
    return new AppError('AI_CONNECTION_ERROR', 'AI servisine bağlanılamadı. İnternet bağlantınızı kontrol edin.', 502);
  }
  if (err instanceof OpenAI.InternalServerError || (status && status >= 500)) {
    return new AppError('AI_SERVER_ERROR', 'AI servisi geçici olarak yanıt veremiyor. Lütfen daha sonra tekrar deneyin.', 502);
  }
  if (err instanceof OpenAI.APIError) {
    return new AppError('AI_API_ERROR', 'AI servisi isteği işlerken bir hata oluştu.', 502);
  }

  return new AppError('AI_UNKNOWN_ERROR', 'AI servisiyle iletişimde beklenmeyen bir hata oluştu.', 502);
}

export default { analyzeIncidentWithAI };
