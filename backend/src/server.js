import app from './app.js';
import config from './config/index.js';
import './repositories/db.js'; // veritabanı ve tabloyu ilk başlangıçta oluşturur

app.listen(config.port, () => {
  console.log(`AI Security Incident Analyzer backend ${config.port} portunda çalışıyor.`);
  if (!config.openaiApiKey) {
    console.warn('[Uyarı] OPENAI_API_KEY tanımlı değil. /api/analyze istekleri hata dönecektir.');
  }
});
