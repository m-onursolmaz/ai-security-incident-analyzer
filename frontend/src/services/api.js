const BASE_URL = '/api';

async function request(path, options = {}) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('Sunucuya bağlanılamadı. Backend çalışıyor mu kontrol edin.');
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const message = body?.error?.message || 'Beklenmeyen bir sunucu hatası oluştu.';
    throw new Error(message);
  }

  return body;
}

export function analyzeIncident(content) {
  return request('/analyze', {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export function fetchAnalyses() {
  return request('/analyses');
}

export function fetchAnalysisById(id) {
  return request(`/analyses/${id}`);
}

export function deleteAnalysis(id) {
  return request(`/analyses/${id}`, { method: 'DELETE' });
}

export function sendFeedback(id, helpful) {
  return request(`/analyses/${id}/feedback`, {
    method: 'POST',
    body: JSON.stringify({ helpful }),
  });
}

export function checkHealth() {
  return request('/health');
}

/**
 * Rapor (PDF/Markdown) indirme isteği. Normal `request()` yardımcısından
 * farklıdır: cevap JSON değil, doğrudan bir dosya (blob)'dur ve backend'in
 * gönderdiği dosya adını Content-Disposition başlığından çıkarır.
 */
async function downloadReportFile(path, email) {
  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
    });
  } catch {
    throw new Error('Sunucuya bağlanılamadı. Backend çalışıyor mu kontrol edin.');
  }

  if (!response.ok) {
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const body = isJson ? await response.json().catch(() => null) : null;
    const message = body?.error?.message || 'Rapor indirilemedi.';
    throw new Error(message);
  }

  const blob = await response.blob();
  const disposition = response.headers.get('content-disposition') || '';
  const match = disposition.match(/filename="([^"]+)"/);
  const filename = match ? match[1] : 'rapor';
  return { blob, filename };
}

export function downloadPdfReport(analysisId, email) {
  return downloadReportFile(`/analyses/${analysisId}/report/pdf`, email);
}

export function downloadMarkdownReport(analysisId, email) {
  return downloadReportFile(`/analyses/${analysisId}/report/markdown`, email);
}

/**
 * TXT/LOG dosyasını backend'e yükler. multipart/form-data kullanır; bu yüzden
 * ortak `request()` yardımcısındaki sabit 'application/json' Content-Type
 * başlığı burada kullanılmaz (tarayıcı multipart sınırını kendisi ayarlar).
 */
export async function uploadLogFile(file) {
  const formData = new FormData();
  formData.append('file', file);

  let response;
  try {
    response = await fetch(`${BASE_URL}/upload-log`, {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new Error('Sunucuya bağlanılamadı. Backend çalışıyor mu kontrol edin.');
  }

  const isJson = response.headers.get('content-type')?.includes('application/json');
  const body = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const message = body?.error?.message || 'Dosya yüklenemedi.';
    throw new Error(message);
  }

  return body;
}

export default {
  analyzeIncident,
  fetchAnalyses,
  fetchAnalysisById,
  deleteAnalysis,
  sendFeedback,
  checkHealth,
  downloadPdfReport,
  downloadMarkdownReport,
  uploadLogFile,
};
