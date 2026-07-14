/**
 * jsPDF'in yerleşik 14 standart fontu (Helvetica, Times, Courier) yalnızca
 * WinAnsi kodlamasını destekler ve "ğ, ş, ı, İ" gibi Türkçe karakterleri
 * içermez. Bu modül, Türkçe karakterleri tam destekleyen Noto Sans fontunu
 * (SIL Open Font License) çalışma zamanında jsPDF dokümanına gömerek
 * PDF raporlarında Unicode metin render edilmesini sağlar.
 *
 * Font dosyaları frontend/public/fonts altında (Git'e dahil) bulunur ve
 * derlenmiş uygulamada da aynı yoldan servis edilir; bu sayede rapor üretimi
 * herhangi bir bilgisayarda ek kurulum gerektirmeden çalışır.
 */

const FONT_FAMILY = 'NotoSans';

const FONT_SOURCES = {
  normal: '/fonts/NotoSans-Regular.ttf',
  bold: '/fonts/NotoSans-Bold.ttf',
};

let cachedBase64ByStyle = null;

function arrayBufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

async function loadFontAsBase64(url) {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Font dosyası yüklenemedi: ${url}`);
  }
  const buffer = await response.arrayBuffer();
  return arrayBufferToBase64(buffer);
}

async function getFontSources() {
  if (!cachedBase64ByStyle) {
    const [normal, bold] = await Promise.all([
      loadFontAsBase64(FONT_SOURCES.normal),
      loadFontAsBase64(FONT_SOURCES.bold),
    ]);
    cachedBase64ByStyle = { normal, bold };
  }
  return cachedBase64ByStyle;
}

/**
 * Türkçe karakter destekli fontu verilen jsPDF dokümanına kaydeder ve
 * varsayılan font olarak ayarlar. Aynı font, sayfa sayısından bağımsız
 * olarak tüm doküman genelinde kullanılabilir hale gelir.
 */
export async function registerTurkishFont(doc) {
  const { normal, bold } = await getFontSources();

  doc.addFileToVFS('NotoSans-Regular.ttf', normal);
  doc.addFont('NotoSans-Regular.ttf', FONT_FAMILY, 'normal');

  doc.addFileToVFS('NotoSans-Bold.ttf', bold);
  doc.addFont('NotoSans-Bold.ttf', FONT_FAMILY, 'bold');

  doc.setFont(FONT_FAMILY, 'normal');

  return FONT_FAMILY;
}

export default { registerTurkishFont };
