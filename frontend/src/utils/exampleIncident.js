export const EXAMPLE_INCIDENT = `Bir kullanıcı, şüpheli bir Microsoft giriş sayfasına tıkladı ve kimlik bilgilerini girmiş olabilir.

Kaynak IP: 185.100.87.25
Şüpheli URL: https://login-microsoft-security-example.com
İlişkili domain: secure-office365-login.example.net
Gönderen e-posta: it-support@example-alerts.com

Log kaydı:
2026-07-10 09:14:22 - Kullanıcı "b.demir" için 8 saniye içinde 6 başarısız giriş denemesi tespit edildi (kaynak IP: 185.100.87.25).
2026-07-10 09:15:03 - Aynı IP adresinden başarılı giriş denemesi kaydedildi.
2026-07-10 09:16:47 - Kullanıcı hesabından olağan dışı bir konumdan (yurt dışı) erişim tespit edildi.

Ek gösterge:
Dosya hash (SHA-256): 9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08
İlgili zafiyet: CVE-2023-23397

Çoklu başarısız giriş denemeleri ve ardından şüpheli konumdan başarılı giriş, olası bir kimlik avı (phishing) ve kimlik bilgisi hırsızlığı (credential theft) senaryosunu düşündürmektedir.`;

export default EXAMPLE_INCIDENT;
