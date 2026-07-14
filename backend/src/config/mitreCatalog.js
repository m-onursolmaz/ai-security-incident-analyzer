/**
 * Yerel MITRE ATT&CK doğrulama kataloğu.
 * AI tarafından döndürülen technique ID burada bulunursa isim/açıklama
 * bu katalogdan alınır; bulunmazsa teknik "unverified" olarak işaretlenir.
 */
const MITRE_CATALOG = {
  T1566: {
    name: 'Phishing',
    description:
      'Saldırganların kullanıcıları kötü amaçlı bağlantı veya eke tıklamaya ikna etmek için sahte iletişim (genellikle e-posta) kullanmasıdır.',
  },
  'T1566.001': {
    name: 'Spearphishing Attachment',
    description:
      'Hedefe özel hazırlanmış, kötü amaçlı ek içeren e-postalar aracılığıyla yapılan hedefli oltalama saldırısıdır.',
  },
  'T1566.002': {
    name: 'Spearphishing Link',
    description:
      'Hedefe özel hazırlanmış, kötü amaçlı bağlantı içeren e-postalar aracılığıyla yapılan hedefli oltalama saldırısıdır.',
  },
  T1110: {
    name: 'Brute Force',
    description:
      'Saldırganların doğru kimlik bilgilerini bulana kadar çok sayıda kullanıcı adı/parola kombinasyonu denemesidir.',
  },
  'T1110.001': {
    name: 'Password Guessing',
    description:
      'Bilinen veya tahmin edilen parola listeleri kullanılarak tek bir hesaba karşı yapılan sistematik giriş denemeleridir.',
  },
  T1071: {
    name: 'Application Layer Protocol',
    description:
      'Komuta kontrol (C2) trafiğini normal ağ trafiğine karıştırmak için HTTP, HTTPS, DNS gibi uygulama katmanı protokollerinin kullanılmasıdır.',
  },
  T1059: {
    name: 'Command and Scripting Interpreter',
    description:
      'Komutları, betikleri veya programları çalıştırmak için komut satırı ya da betik yorumlayıcılarının kötüye kullanılmasıdır.',
  },
  T1078: {
    name: 'Valid Accounts',
    description:
      'Saldırganların savunmayı atlatmak ve kalıcılık sağlamak için geçerli/çalınmış hesap kimlik bilgilerini kullanmasıdır.',
  },
  T1204: {
    name: 'User Execution',
    description:
      'Bir kullanıcının, saldırganın kod çalıştırmasına yol açan bir dosyayı veya bağlantıyı çalıştırmasıdır.',
  },
  'T1204.001': {
    name: 'Malicious Link',
    description:
      'Kullanıcının kötü amaçlı bir web sayfasına yönlendiren bağlantıya tıklaması sonucu kodun tetiklenmesidir.',
  },
  'T1204.002': {
    name: 'Malicious File',
    description:
      'Kullanıcının kötü amaçlı bir dosyayı açması veya çalıştırması sonucu kodun tetiklenmesidir.',
  },
  T1041: {
    name: 'Exfiltration Over C2 Channel',
    description:
      'Verinin, mevcut komuta kontrol (C2) kanalı üzerinden dışarı sızdırılmasıdır.',
  },
  T1048: {
    name: 'Exfiltration Over Alternative Protocol',
    description:
      'Verinin, ana C2 kanalı dışında farklı bir protokol kullanılarak dışarı sızdırılmasıdır.',
  },
  T1087: {
    name: 'Account Discovery',
    description:
      'Saldırganların sistem veya alan üzerindeki hesapları listelemeye çalışmasıdır.',
  },
  T1595: {
    name: 'Active Scanning',
    description:
      'Saldırganların saldırı öncesinde hedef altyapıyı aktif olarak taramasıdır (port taraması, güvenlik açığı taraması vb.).',
  },
  T1105: {
    name: 'Ingress Tool Transfer',
    description:
      'Saldırganların ele geçirdikleri sisteme dışarıdan araç veya dosya indirmesidir.',
  },
  T1021: {
    name: 'Remote Services',
    description:
      'Saldırganların RDP, SSH gibi uzak erişim servislerini kullanarak sistemler arasında yanal hareket etmesidir.',
  },
  T1486: {
    name: 'Data Encrypted for Impact',
    description:
      'Sistem ve ağ kaynaklarının kullanılabilirliğini bozmak amacıyla verinin şifrelenmesidir (fidye yazılımı davranışı).',
  },
};

export function lookupMitreTechnique(id) {
  if (!id || typeof id !== 'string') return null;
  const normalizedId = id.trim().toUpperCase();
  return MITRE_CATALOG[normalizedId] || null;
}

export default MITRE_CATALOG;
