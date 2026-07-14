import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AppError from './AppError.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Font dosyaları frontend/public/fonts altında zaten mevcut (Noto Sans, SIL OFL
// lisanslı, Türkçe karakter desteği doğrulanmış). Backend, gereksiz bir kopya
// oluşturmak yerine aynı dosyaları monorepo içinden okur.
const FONTS_DIR = path.join(__dirname, '..', '..', '..', 'frontend', 'public', 'fonts');
const FONT_FAMILY = 'NotoSans';

const FONT_FILES = {
  normal: path.join(FONTS_DIR, 'NotoSans-Regular.ttf'),
  bold: path.join(FONTS_DIR, 'NotoSans-Bold.ttf'),
};

let cachedBase64ByStyle = null;

function readFontAsBase64(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new AppError(
      'PDF_FONT_MISSING',
      'PDF raporu için gerekli Türkçe karakter destekli font dosyası bulunamadı.',
      500
    );
  }
  return fs.readFileSync(filePath).toString('base64');
}

function getFontSources() {
  if (!cachedBase64ByStyle) {
    cachedBase64ByStyle = {
      normal: readFontAsBase64(FONT_FILES.normal),
      bold: readFontAsBase64(FONT_FILES.bold),
    };
  }
  return cachedBase64ByStyle;
}

/**
 * Türkçe karakter destekli Noto Sans fontunu verilen jsPDF dokümanına kaydeder
 * ve varsayılan font olarak ayarlar. Font dosyaları ilk çağrıda okunup bellekte
 * önbelleğe alınır; sonraki çağrılar diskten tekrar okuma yapmaz.
 */
export function registerTurkishFont(doc) {
  const { normal, bold } = getFontSources();

  doc.addFileToVFS('NotoSans-Regular.ttf', normal);
  doc.addFont('NotoSans-Regular.ttf', FONT_FAMILY, 'normal');

  doc.addFileToVFS('NotoSans-Bold.ttf', bold);
  doc.addFont('NotoSans-Bold.ttf', FONT_FAMILY, 'bold');

  doc.setFont(FONT_FAMILY, 'normal');

  return FONT_FAMILY;
}

export default { registerTurkishFont };
