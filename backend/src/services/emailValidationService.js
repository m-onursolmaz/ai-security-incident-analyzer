import { promises as dns } from 'node:dns';
import AppError from '../utils/AppError.js';

const MAX_EMAIL_LENGTH = 254;
const LOCAL_PART_REGEX = /^[a-zA-Z0-9._%+-]+$/;
const DOMAIN_PART_REGEX = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,63}$/;

function normalizeEmail(rawEmail) {
  return typeof rawEmail === 'string' ? rawEmail.trim().toLowerCase() : '';
}

/**
 * E-posta biçimini doğrular: boş olamaz, 254 karakteri geçemez, tek bir '@'
 * içermeli, geçerli bir yerel bölüm ve domain bölümüne sahip olmalıdır.
 * Geçersizse AppError fırlatır; geçerliyse { localPart, domainPart } döner.
 */
function validateEmailFormat(email) {
  if (!email) {
    throw new AppError('VALIDATION_ERROR', 'E-posta adresi boş bırakılamaz.', 400);
  }
  if (email.length > MAX_EMAIL_LENGTH) {
    throw new AppError('VALIDATION_ERROR', `E-posta adresi çok uzun (maksimum ${MAX_EMAIL_LENGTH} karakter).`, 400);
  }

  const atCount = (email.match(/@/g) || []).length;
  if (atCount !== 1) {
    throw new AppError('VALIDATION_ERROR', 'E-posta adresi geçerli değil (tek bir "@" içermelidir).', 400);
  }

  const [localPart, domainPart] = email.split('@');
  if (!localPart || !LOCAL_PART_REGEX.test(localPart)) {
    throw new AppError('VALIDATION_ERROR', 'E-posta adresinin yerel bölümü geçerli değil.', 400);
  }
  if (!domainPart || !DOMAIN_PART_REGEX.test(domainPart)) {
    throw new AppError('VALIDATION_ERROR', 'E-posta adresinin domain bölümü geçerli değil.', 400);
  }

  return { localPart, domainPart };
}

// DNS sorgusunun ulaştığı sonucu iç kullanım için sınıflandırır. Kullanıcıya
// hiçbir zaman "e-posta sahipliği doğrulandı" anlamına gelecek biçimde
// gösterilmez; yalnızca hangi dallanmanın izlendiğini belgeler.
const MX_STATUS = {
  VERIFIED: 'mx_verified',
  DNS_UNAVAILABLE: 'format_valid_dns_unavailable',
};

/**
 * Domainin en az bir MX kaydına sahip olduğunu doğrular. Bu, e-postanın
 * gerçekten kullanıcıya ait olduğunu KANITLAMAZ; yalnızca domainin mail
 * alabilecek bir sunucusu olduğunu gösterir (doğrulama e-postası gönderilmez).
 *
 * - DNS sorgusu tamamlanır ve MX kaydı bulunursa: kabul edilir (mx_verified).
 * - DNS sorgusu tamamlanır ve domainin/MX kaydının KESİN OLARAK bulunmadığı
 *   anlaşılırsa (ENOTFOUND/ENODATA): e-posta reddedilir.
 * - DNS altyapısına erişilemediği için sonuç belirsizse (zaman aşımı, resolver
 *   geçici hatası, bağlantı reddi vb.): e-posta reddedilmez; yalnızca biçim
 *   doğrulaması geçerli sayılır (format_valid_dns_unavailable) ve rapor
 *   indirmeye izin verilir. Bu durum kullanıcıya sahiplik doğrulanmış gibi
 *   asla sunulmaz.
 */
async function verifyDomainHasMx(domainPart) {
  try {
    const records = await dns.resolveMx(domainPart);
    if (!records || records.length === 0) {
      throw new AppError(
        'EMAIL_DOMAIN_INVALID',
        'E-posta domaininin geçerli bir mail sunucusu (MX kaydı) bulunamadı.',
        422
      );
    }
    return MX_STATUS.VERIFIED;
  } catch (err) {
    if (err instanceof AppError) throw err;

    if (err.code === 'ENOTFOUND' || err.code === 'ENODATA') {
      throw new AppError(
        'EMAIL_DOMAIN_INVALID',
        'E-posta domaininin geçerli bir mail sunucusu (MX kaydı) bulunamadı.',
        422
      );
    }

    // ETIMEOUT, EAI_AGAIN, ECONNREFUSED, ESERVFAIL gibi bilinen geçici hatalar
    // ile bilinmeyen/kod taşımayan resolver hataları aynı şekilde ele alınır:
    // domainin MX kaydı olmadığı KANITLANMADI, bu yüzden istek reddedilmez.
    return MX_STATUS.DNS_UNAVAILABLE;
  }
}

/**
 * Bir rapor indirme isteği için e-postayı uçtan uca doğrular: normalize eder,
 * biçimini kontrol eder ve domainin MX kaydını sorgular. Başarılıysa normalize
 * edilmiş e-postayı döner. NOT: e-posta sahipliğini doğrulamaz.
 */
export async function validateEmailForReport(rawEmail) {
  const email = normalizeEmail(rawEmail);
  const { domainPart } = validateEmailFormat(email);
  await verifyDomainHasMx(domainPart);
  return email;
}

export default { validateEmailForReport };
