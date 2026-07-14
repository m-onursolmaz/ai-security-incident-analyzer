import AppError from '../utils/AppError.js';

/**
 * Merkezi Express error handler. Tüm hataları standart
 * { error: { code, message } } JSON formatına çevirir.
 * Hassas hata detaylarını (stack, API anahtarı vb.) asla client'a göndermez.
 */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({
      error: { code: err.code, message: err.message },
    });
  }

  if (err?.type === 'entity.too.large' || err?.status === 413) {
    return res.status(413).json({
      error: { code: 'PAYLOAD_TOO_LARGE', message: 'İstek gövdesi izin verilen boyutu aşıyor.' },
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: { code: 'INVALID_JSON', message: 'Gönderilen JSON gövdesi ayrıştırılamadı.' },
    });
  }

  console.error('[Beklenmeyen Hata]', err?.message || err);
  return res.status(500).json({
    error: { code: 'INTERNAL_ERROR', message: 'Beklenmeyen bir sunucu hatası oluştu.' },
  });
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: `${req.method} ${req.originalUrl} bulunamadı.` },
  });
}

export default { errorHandler, notFoundHandler };
