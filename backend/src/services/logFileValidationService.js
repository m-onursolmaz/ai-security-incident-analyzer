import path from 'node:path';
import AppError from '../utils/AppError.js';
import config from '../config/index.js';

// Bilinen binary dosya biçimlerinin baytları ile başlayan (magic number) imzaları.
// Uzantısı .txt/.log olarak değiştirilmiş bir binary dosyayı da yakalar.
const BINARY_MAGIC_SIGNATURES = [
  [0x4d, 0x5a], // EXE/DLL (MZ)
  [0x50, 0x4b, 0x03, 0x04], // ZIP / DOCX / XLSX (PK..)
  [0x50, 0x4b, 0x05, 0x06],
  [0x50, 0x4b, 0x07, 0x08],
  [0x25, 0x50, 0x44, 0x46], // PDF (%PDF)
  [0x89, 0x50, 0x4e, 0x47], // PNG
  [0xff, 0xd8, 0xff], // JPEG
  [0x47, 0x49, 0x46, 0x38], // GIF8
  [0x52, 0x61, 0x72, 0x21], // RAR!
  [0x37, 0x7a, 0xbc, 0xaf], // 7Z
];

function matchesBinarySignature(buffer) {
  return BINARY_MAGIC_SIGNATURES.some((signature) => signature.every((byte, index) => buffer[index] === byte));
}

function hasNullByte(buffer) {
  return buffer.includes(0x00);
}

function decodeUtf8Strict(buffer) {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    return null;
  }
}

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

// \t \n \r dışındaki kontrol karakterlerini "yazdırılamaz" sayar.
function printableRatio(text) {
  if (text.length === 0) return 1;
  const nonPrintable = text.match(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g) || [];
  return 1 - nonPrintable.length / text.length;
}

/**
 * Dosya adından yol bilgisini kaldırır, yalnızca güvenli basename'i döner.
 */
export function sanitizeUploadedFilename(originalName) {
  const base = path.basename(String(originalName || 'upload.txt'));
  return base.replace(/[\\/:*?"<>|]/g, '_') || 'upload.txt';
}

/**
 * Yüklenen dosyanın içeriğini güvenli düz metin olarak doğrular:
 * - Bilinen binary imzaları (EXE, ZIP, PDF, görsel vb.) reddedilir.
 * - Null byte içeren dosyalar reddedilir.
 * - UTF-8 olarak çözülemeyen/bozuk metin reddedilir.
 * - Yazdırılabilir karakter oranı çok düşük içerik reddedilir.
 * - UTF-8 BOM varsa temizlenir.
 * - İçerik tek başına maksimum analiz karakter sınırını aşarsa reddedilir.
 * Başarılıysa güvenli, düz metin içeriği döner.
 */
export function validateAndDecodeTextFile(buffer) {
  if (matchesBinarySignature(buffer)) {
    throw new AppError(
      'BINARY_FILE_NOT_ALLOWED',
      'Dosya içeriği düz metin değil (bilinen bir binary dosya biçimi tespit edildi).',
      400
    );
  }

  if (hasNullByte(buffer)) {
    throw new AppError('BINARY_FILE_NOT_ALLOWED', 'Dosya içeriği düz metin değil (null byte tespit edildi).', 400);
  }

  const decoded = decodeUtf8Strict(buffer);
  if (decoded === null) {
    throw new AppError('INVALID_TEXT_ENCODING', 'Dosya içeriği geçerli bir UTF-8 metni olarak çözülemedi.', 400);
  }

  const text = stripBom(decoded);

  if (printableRatio(text) < 0.9) {
    throw new AppError(
      'INVALID_TEXT_ENCODING',
      'Dosya içeriği güvenli, yazdırılabilir düz metin olarak tanınmadı.',
      400
    );
  }

  if (text.length > config.maxInputLength) {
    throw new AppError(
      'CONTENT_TOO_LONG',
      `Dosya içeriği tek başına maksimum ${config.maxInputLength} karakter sınırını aşıyor.`,
      400
    );
  }

  return text;
}

export default { sanitizeUploadedFilename, validateAndDecodeTextFile };
