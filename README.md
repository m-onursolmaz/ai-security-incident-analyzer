# AI Security Incident Analyzer

Yapay zekâ destekli, web tabanlı bir siber güvenlik olayı analiz uygulaması. Bir SOC (Security Operations Center) analistinin güvenlik olaylarını (IP, domain, URL, e-posta başlığı, log kaydı, alert açıklaması, IOC listesi vb.) hızlıca değerlendirmesine yardımcı olan, basitleştirilmiş bir SIEM/SOC analiz ortamını simüle eden bir **karar destek** aracıdır.

![AI Security Incident Analyzer Ana Ekran](screenshots/ana-ekran.png)

## Projenin Amacı

Kullanıcının serbest metin olarak girdiği bir güvenlik olayını (log, IOC, alert açıklaması, URL vb.) alır, kural tabanlı bir IOC çıkarım motoruyla ön analiz yapar, ardından OpenAI API'siyle yapılandırılmış (structured JSON) bir güvenlik analizi üretir. Sonuç; risk seviyesi, saldırı türü, IOC özeti, MITRE ATT&CK eşleştirmesi ve önerilen aksiyonlar olarak sunulur, SQLite'ta saklanır ve Markdown/PDF olarak raporlanabilir.

> Üretilen analizler bir SOC analisti tarafından değerlendirilmeli ve doğrulanmalıdır. Kritik güvenlik kararları yalnızca AI çıktısına dayandırılmamalıdır.



## Özellikler

- IP, domain, URL, e-posta başlığı, log kaydı, alert açıklaması veya serbest metni tek bir alandan analiz etme
- Kural tabanlı IOC çıkarımı (IPv4, IPv6, URL, domain, e-posta, MD5, SHA-1, SHA-256, CVE)
- OpenAI Responses API ile yapılandırılmış (structured) JSON analiz: risk seviyesi, saldırı türü, IOC özeti, MITRE ATT&CK eşleştirmesi, önerilen aksiyonlar
- Yerel MITRE ATT&CK doğrulama kataloğu — katalogda olmayan teknikler "Unverified" olarak işaretlenir
- IOC'leri tekli veya toplu kopyalama
- Son 20 analizi kapsayan geçmiş, analiz detayına dönme ve analiz silme
- "AI doğru analiz yaptı mı?" (Evet/Hayır) geri bildirimi, SQLite'a kaydedilir
- Arayüzde yalnızca ilk önerilen aksiyon gösterilir; kalan öneriler istemciye gönderilmez ve yalnızca indirilen raporlarda yer alır (bkz. [API Response Redaction](#api-response-redaction))
- E-posta biçimi ve mümkün olduğunda domain/MX kontrolü sonrasında tam Markdown ve PDF raporu indirme
- PDF raporlarının her sayfasında tekrarlanan "onursolmaz" filigranı; Türkçe karakter desteği için gömülü Noto Sans fontu kullanılır. Markdown raporunda filigran yoktur
- En fazla 2 MB boyutundaki `.txt`/`.log` dosyalarını güvenlik doğrulamalarından geçirip olay giriş alanına ekleme
- Dark/Light tema (localStorage'da saklanır)
- Duyarlı (responsive) arayüz — masaüstü, tablet, mobil
- Türkçe kullanıcı arayüzü



## Kullanılan Teknolojiler

**Frontend:** React, Vite, saf CSS (harici UI framework yok)

**Backend:** Node.js, Express, OpenAI resmi Node.js paketi (`openai`), dotenv, cors, `jspdf` (PDF backend'de üretilir), `multer` (dosya yükleme, yalnızca bellek/RAM üzerinde), `node:dns/promises` (e-posta domain/MX kontrolü)

**Veritabanı:** SQLite (`better-sqlite3`)

**Geliştirme:** npm workspaces, `concurrently` (frontend + backend'i birlikte çalıştırma)

**Diğer:** Docker & Docker Compose (opsiyonel — bkz. [Docker](#docker-opsiyonel) bölümü)

## Mimari Yapı

```
ai-security-incident-analyzer/
├── backend/
│   ├── src/
│   │   ├── config/         # Ortam değişkenleri, MITRE kataloğu, rapor Türkçe etiketleri
│   │   ├── controllers/    # Route handler'ları (analysis, report, upload, health)
│   │   ├── routes/         # Express router'ları
│   │   ├── services/       # iocExtractor, openaiService, analysisService, reportService,
│   │   │                   # emailValidationService, logFileValidationService
│   │   ├── repositories/   # SQLite erişimi (db.js, analysisRepository.js, reportDownloadRepository.js)
│   │   ├── middleware/     # errorHandler, notFoundHandler, uploadMiddleware (multer)
│   │   ├── utils/          # AppError, asyncHandler, validators, sanitizeAnalysis, pdfFonts, pdfWatermark
│   │   ├── data/           # SQLite veritabanı dosyası (Git'e gönderilmez)
│   │   ├── app.js
│   │   └── server.js
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── public/fonts/       # Noto Sans TTF (SIL OFL) — backend de aynı dosyaları okur
│   ├── src/
│   │   ├── components/     # IncidentInput, AnalysisResult, RiskBadge, IOCList, MitreMapping,
│   │   │                   # RecommendedActions, ReportDownloadModal, ...
│   │   ├── pages/          # HomePage
│   │   ├── services/       # api.js
│   │   ├── utils/          # labels, exampleIncident, downloadBlob
│   │   ├── hooks/          # useTheme
│   │   ├── styles/         # variables.css, global.css, components.css
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
├── package.json            # Root: npm workspaces + concurrently ile dev scripti
├── .env.example
└── .gitignore
```

Backend katmanlı bir yapı izler: **route → controller → service → repository**. IOC çıkarımı ve OpenAI entegrasyonu ayrı servis dosyalarında izole edilmiştir; MITRE ATT&CK doğrulama kataloğu ayrı bir yapılandırma dosyasındadır (`backend/src/config/mitreCatalog.js`).

## Gereksinimler

- Node.js 18 veya üzeri (better-sqlite3 native modül derlemesi için build araçları gerekebilir; Windows'ta genellikle önceden derlenmiş binary kullanılır)
- npm 9 veya üzeri (workspaces desteği için)
- Geçerli bir OpenAI API anahtarı (gerçek AI analizi için)



## Kurulum

```bash
npm install
```

Bu komut root, backend ve frontend workspaces bağımlılıklarının tamamını kurar.

Ardından `.env.example` dosyasını proje **kök dizininde** `.env` olarak kopyalayın:

**Windows (PowerShell):**

```powershell
Copy-Item .env.example .env
```

**Linux / macOS:**

```bash
cp .env.example .env
```

`.env` dosyasını açıp `OPENAI_API_KEY` ve `OPENAI_MODEL` değerlerini kendi bilgilerinizle doldurun.

### .env Değişkenleri


| Değişken           | Açıklama                                                           | Örnek                   |
| ------------------ | ------------------------------------------------------------------ | ----------------------- |
| `OPENAI_API_KEY`   | OpenAI API anahtarınız (kullanıcı tarafından doldurulur)           | `sk-...`                |
| `OPENAI_MODEL`     | Kullanılacak model adı (kullanıcı tarafından doldurulur)           | `gpt-4o-mini`           |
| `PORT`             | Backend portu                                                      | `3000`                  |
| `FRONTEND_URL`     | CORS için izin verilen frontend adresi                             | `http://localhost:5173` |
| `MAX_INPUT_LENGTH` | Analiz isteğinde izin verilen maksimum karakter sayısı (opsiyonel) | `8000`                  |


`OPENAI_API_KEY` boş bırakılırsa uygulama çökmez; yalnızca `/api/analyze` isteği anlaşılır bir hata mesajıyla (`AI_CONFIG_ERROR`) reddedilir. Diğer tüm endpoint'ler (geçmiş, health check vb.) normal çalışmaya devam eder.

## Uygulamayı Çalıştırma

```bash
npm run dev
```

`concurrently` ile backend ve frontend'i aynı anda geliştirme modunda başlatır:

- Backend: **[http://localhost:3000](http://localhost:3000)**
- Frontend: **[http://localhost:5173](http://localhost:5173)** (tarayıcıda açılması gereken adres)

Yalnızca backend: `npm run dev:backend`
Yalnızca frontend: `npm run dev:frontend`

## Docker (Opsiyonel)

Projede `backend/Dockerfile`, `frontend/Dockerfile` ve kök dizinde `docker-compose.yml` bulunur:

```bash
docker compose up --build
```

- Docker kullanımı tamamen opsiyoneldir; doğrulanmış yerel geliştirme yöntemi `npm run dev` komutudur.
- Bu yapılandırma bu ortamda uçtan uca çalıştırılıp doğrulanmamıştır.
- Production senaryosunda frontend-backend iletişimi için bir reverse proxy veya ek API adresi yapılandırması gerekebilir (geliştirmede kullanılan Vite dev-proxy, statik production build'de devreye girmez).



## API Endpoint'leri


| Method   | Endpoint                            | Açıklama                                                                                                                              |
| -------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `POST`   | `/api/analyze`                      | Olay metnini analiz eder, kaydeder ve redaksiyonlu sonucu döner                                                                       |
| `GET`    | `/api/analyses`                     | Son 20 analizi (özet bilgilerle) listeler                                                                                             |
| `GET`    | `/api/analyses/:id`                 | Belirtilen analizin redaksiyonlu detaylarını döner                                                                                    |
| `DELETE` | `/api/analyses/:id`                 | Belirtilen analizi siler                                                                                                              |
| `POST`   | `/api/analyses/:id/feedback`        | Analiz için geri bildirim kaydeder (`{ "helpful": true/false }`)                                                                      |
| `POST`   | `/api/analyses/:id/report/pdf`      | E-posta biçimi ve mümkün olduğunda domain/MX kontrolü sonrası tam PDF raporunu (filigranlı) dosya olarak döner (`{ "email": "..." }`) |
| `POST`   | `/api/analyses/:id/report/markdown` | E-posta biçimi ve mümkün olduğunda domain/MX kontrolü sonrası tam Markdown raporunu dosya olarak döner (`{ "email": "..." }`)         |
| `POST`   | `/api/upload-log`                   | `.txt`/`.log` dosyasını doğrular ve güvenli düz metin içeriğini döner (`multipart/form-data`, alan adı `file`)                        |
| `GET`    | `/api/health`                       | Backend ve veritabanı durumunu döner                                                                                                  |


Tüm hatalar şu standart formatta döner:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Olay verisi boş bırakılamaz."
  }
}
```



## API Response Redaction

`POST /api/analyze` ve `GET /api/analyses/:id` cevaplarında `recommendedActions` dizisi yalnızca **ilk** öneriyi içerir; kalan önerilerin gerçek metinleri bu cevaplarda bulunmaz. `hiddenRecommendedActionsCount` alanı yalnızca kaç önerinin gizlendiğini belirtir:

```json
{
  "recommendedActions": [
    { "priority": "Immediate", "action": "İlk müdahale önerisi" }
  ],
  "hiddenRecommendedActionsCount": 3
}
```

Bu dönüşüm tek bir ortak backend fonksiyonunda yapılır (`backend/src/utils/sanitizeAnalysis.js` → `sanitizeAnalysisForClient()`). Gizlenen öneriler DOM'da, React state/props'ta, localStorage/sessionStorage'da veya normal API cevaplarında hiçbir zaman bulunmaz. Tam öneri listesi yalnızca SQLite'taki `result_json` alanında saklanır ve yalnızca backend tarafından üretilen PDF/Markdown raporlarında kullanılır.

## Örnek Analiz

**Örnek girdi:**

```
Bir kullanıcı, şüpheli bir Microsoft giriş sayfasına tıkladı ve kimlik bilgilerini girmiş olabilir.

Kaynak IP: 185.100.87.25
Şüpheli URL: https://login-microsoft-security-example.com

Log kaydı:
2026-07-10 09:14:22 - Kullanıcı "b.demir" için 8 saniye içinde 6 başarısız giriş denemesi tespit edildi.
2026-07-10 09:15:03 - Aynı IP adresinden başarılı giriş denemesi kaydedildi.
```

Arayüzdeki **"Örnek Olay Yükle"** butonu, benzer (gerçek kişisel veri içermeyen) bir senaryoyu otomatik olarak metin alanına yükler.

**Tipik çıktı:**

- **Incident Summary:** Olayın 3-5 cümlelik Türkçe özeti
- **Risk Level:** `High` — kimlik bilgisi çalınmış olabileceği için
- **Attack Type:** Ana tür `Phishing`, ek tür `Credential Theft`
- **IOC Summary:** IP, domain, URL gruplandırılmış olarak listelenir
- **MITRE ATT&CK Mapping:** Olay bulgularına göre ilişkilendirilen ve yerel katalogla doğrulanan teknikler
- **Recommended Actions:** Öncelik etiketli aksiyon listesi (arayüzde yalnızca ilki görünür)



## Rapor İndirme ve E-posta Kontrolü

"PDF İndir" veya "Markdown İndir" butonuna basıldığında ortak bir modal açılır ve bir e-posta adresi istenir. Backend indirmeden önce şu adımları uygular:

1. Adres normalize edilir (boşluklar temizlenir, küçük harfe çevrilir) ve biçimi doğrulanır (boş olamaz, maksimum 254 karakter, tek bir `@`, geçerli yerel ve domain bölümü). Biçim geçersizse istek reddedilir.
2. Domainin `node:dns/promises` ile MX kaydı sorgulanır.
  - Domain veya MX kaydının **kesin olarak bulunmadığı** anlaşılırsa (`ENOTFOUND`/`ENODATA`) istek reddedilir.
  - DNS sorgusu geçici bir altyapı sorunuyla sonuçlanırsa (`ETIMEOUT`, `EAI_AGAIN`, `ECONNREFUSED`, `ESERVFAIL` vb.) istek reddedilmez; biçim doğrulaması geçerliyse rapora izin verilir.
3. Kontrol başarılıysa seçilen rapor backend'de üretilir ve dosya olarak döner. Başarılı istek `analysis_id`, `email`, `format` (`pdf`/`markdown`) ve `downloaded_at` alanlarıyla `report_downloads` tablosuna kaydedilir; başarısız doğrulama denemeleri kaydedilmez.

**Bu sürüm doğrulama e-postası veya tek kullanımlık kod göndermediği için e-posta adresinin varlığını ya da sahipliğini doğrulamaz. MX kaydı yalnızca domainin e-posta alabilecek şekilde yapılandırıldığını gösterir.** Biçimsel olarak geçerli fakat kullanıcıya ait olmayan bir adres bu kontrolden geçebilir. Bu nedenle arayüz sahiplik ima eden bir ifade değil, "E-posta adresi geçerli görünüyor. Rapor hazırlanıyor." gibi doğru bir mesaj gösterir.

## Dosya Yükleme (TXT / LOG)

Olay giriş alanının yanındaki **"TXT / LOG Dosyası Yükle"** butonuyla en fazla 2 MB boyutunda `.txt` veya `.log` dosyası seçilebilir. Dosya `POST /api/upload-log` ile gönderilir; backend onu **diske kaydetmeden**, yalnızca bellekte (RAM) şu kontrollerden geçirir:

- Uzantı kontrolü (`.txt`/`.log`, büyük/küçük harf duyarsız)
- Bilinen binary dosya imzalarının kontrolü (EXE, ZIP/Office, PDF, PNG, JPEG, GIF, RAR, 7Z) — uzantısı `.txt` olarak değiştirilmiş bir binary dosya da bu şekilde yakalanır
- Null byte kontrolü
- UTF-8 doğrulaması (BOM varsa temizlenir) ve yazdırılabilir karakter oranı kontrolü
- `MAX_INPUT_LENGTH` sınırı — içerik tek başına bu sınırı aşarsa `CONTENT_TOO_LONG` hatası döner

Bu kontroller bilinen riskli dosya türlerini ve bozuk/binary içerikleri elemeye yöneliktir; her türlü zararlı dosyayı kesin olarak engellediği iddia edilmez. Doğrulanan düz metin içerik, mevcut textarea içeriği **silinmeden** aralarına bir ayırıcı konularak sonuna eklenir. Dosya içeriği hiçbir şekilde HTML olarak render edilmez veya çalıştırılmaz; yalnızca düz metin olarak işlenir.

## Ekran Görüntüleri

### AI Destekli Olay Analizi

AI tarafından oluşturulan olay özeti, risk seviyesi ve saldırı türü değerlendirmesi.

![AI Destekli Olay Analizi](screenshots/analiz-sonucu.png)

### MITRE ATT&CK ve Önerilen Aksiyonlar

MITRE ATT&CK eşleştirmeleri, ilk müdahale önerisi ve tam rapora yönlendiren kilitli öneriler alanı.

![MITRE ATT&CK ve Önerilen Aksiyonlar](screenshots/mitre-kilit-oneriler.png)

## Güvenlik Önlemleri

- OpenAI API anahtarı yalnızca backend'de, ortam değişkeni olarak tutulur; frontend'e hiçbir şekilde gönderilmez
- `.env` dosyası `.gitignore` ile Git'e dahil edilmez
- Kullanıcı girdisi doğrudan HTML olarak render edilmez (`dangerouslySetInnerHTML` kullanılmaz)
- Backend'de JSON body limiti (`256kb`) ve giriş uzunluğu kontrolü (`MAX_INPUT_LENGTH`) uygulanır
- SQL sorgularında yalnızca parametreli (prepared statement) sorgular kullanılır; string birleştirme yapılmaz
- Merkezi Express error handler tüm hataları standart `{ error: { code, message } }` formatına çevirir; hassas hata detayları (stack trace, API anahtarı vb.) client'a gönderilmez
- Hassas bilgiler konsola loglanmaz
- CORS yalnızca `FRONTEND_URL` ortam değişkeninde tanımlı origin'e izin verir
- AI'ye gönderilen sistem promptu; IOC, CVE ve MITRE Technique ID uydurmamasını, saldırı talimatı üretmemesini ve yalnızca sağlanan kanıtlara dayanmasını talep eder
- Önerilen aksiyonlar backend'de redakte edilir (bkz. [API Response Redaction](#api-response-redaction))
- Rapor indirme e-postaları yalnızca başarılı indirmelerde kaydedilir; terminale loglanmaz, hata cevaplarına eklenmez
- Yüklenen `.txt`/`.log` dosyaları yalnızca RAM üzerinde doğrulanır, diske yazılmaz ve çalıştırılmaz



## Bilinen Sınırlamalar

- IOC çıkarımı düzenli ifadelere (regex) dayanır; her zaman %100 doğru olmayabilir (örn. bazı sürüm numaraları veya user-agent dizgeleri IP/domain ile karışabilir)
- IPv6 doğrulaması basitleştirilmiş bir algoritma kullanır; tüm geçerli IPv6 gösterim biçimlerini kapsamayabilir
- Yerel MITRE ATT&CK doğrulama kataloğu sınırlı sayıda teknik içerir; katalogda olmayan gerçek teknikler "Unverified" olarak işaretlenir
- Docker yapılandırması bu ortamda uçtan uca doğrulanmamıştır; production kullanımında ek yapılandırma (reverse proxy vb.) gerekebilir
- Uygulama tek kullanıcılı bir SOC simülasyonu için tasarlanmıştır; çoklu kullanıcı, kimlik doğrulama veya yetkilendirme içermez
- E-posta adresinin sahipliği doğrulanmaz; DNS geçici olarak kullanılamazsa yalnızca biçim kontrolüne dayanılarak indirmeye izin verilebilir (ayrıntı için "Rapor İndirme ve E-posta Kontrolü" bölümüne bakın)
- PDF filigranı sabit "onursolmaz" metnidir ve değiştirilemez



## Gelecekte Eklenebilecek Özellikler

- Kullanıcı kimlik doğrulama ve çok kullanıcılı destek
- Harici tehdit istihbaratı (threat intelligence) servisleriyle IOC zenginleştirme entegrasyonu
- Analiz geçmişinde arama ve filtreleme
- Tek kullanımlık doğrulama kodu veya doğrulama bağlantısı ile gerçek e-posta sahipliği doğrulaması
- Toplu (batch) olay analizi
- Analiz sonuçlarının dışa aktarımı için ek formatlar (CSV, STIX)

