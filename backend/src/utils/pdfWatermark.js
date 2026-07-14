/**
 * PDF raporlarına tekrarlanan filigran ekleyen, tekrar kullanılabilir yardımcı
 * fonksiyon. Filigran metni sabittir ve dışarıdan parametre olarak
 * değiştirilemez (kullanıcı girdisiyle override edilemez).
 */
const WATERMARK_TEXT = 'onursolmaz';
const WATERMARK_OPACITY = 0.28;
const WATERMARK_ANGLE = 35;
const WATERMARK_FONT_SIZE = 26;
const WATERMARK_COLOR = [150, 150, 150];
const STEP_X = 190;
const STEP_Y = 130;

/**
 * Verilen jsPDF dokümanının GEÇERLİ sayfasının tamamına, arka planda kalacak
 * biçimde tekrarlanan "onursolmaz" filigranını çizer. Rapor içeriği bu
 * çağrıdan SONRA yazılmalıdır ki filigran metnin arkasında kalsın.
 * Çağrı sonunda doküman durumu (opacity, font, renk) normale döndürülür.
 */
export function applyWatermark(doc, fontFamily) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const watermarkState = new doc.GState({ opacity: WATERMARK_OPACITY });
  const normalState = new doc.GState({ opacity: 1 });

  doc.setGState(watermarkState);
  doc.setFont(fontFamily, 'bold');
  doc.setFontSize(WATERMARK_FONT_SIZE);
  doc.setTextColor(...WATERMARK_COLOR);

  for (let y = 30; y < pageHeight + STEP_Y; y += STEP_Y) {
    for (let x = -60; x < pageWidth + STEP_X; x += STEP_X) {
      doc.text(WATERMARK_TEXT, x, y, { angle: WATERMARK_ANGLE });
    }
  }

  // Doküman durumunu, ana rapor içeriği tam opak biçimde yazılabilsin diye normale döndür.
  doc.setGState(normalState);
  doc.setTextColor(0, 0, 0);
  doc.setFont(fontFamily, 'normal');
}

export default { applyWatermark };
