import AppError from './AppError.js';
import config from '../config/index.js';

/**
 * POST /api/analyze gövdesindeki `content` alanını doğrular.
 */
export function validateIncidentContent(content) {
  if (content === undefined || content === null) {
    throw new AppError('VALIDATION_ERROR', 'Olay verisi (content) zorunludur.', 400);
  }

  if (typeof content !== 'string') {
    throw new AppError('VALIDATION_ERROR', 'Olay verisi (content) metin (string) olmalıdır.', 400);
  }

  const trimmed = content.trim();

  if (trimmed.length === 0) {
    throw new AppError('VALIDATION_ERROR', 'Olay verisi boş bırakılamaz.', 400);
  }

  if (content.length > config.maxInputLength) {
    throw new AppError(
      'VALIDATION_ERROR',
      `Olay verisi çok uzun. Maksimum ${config.maxInputLength} karakter girilebilir.`,
      400
    );
  }

  return trimmed;
}

/**
 * :id route parametresini doğrular ve sayıya çevirir.
 */
export function validateIdParam(rawId) {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError('VALIDATION_ERROR', 'Geçersiz analiz kimliği (id).', 400);
  }
  return id;
}

/**
 * POST /api/analyses/:id/feedback gövdesini doğrular.
 */
export function validateFeedbackBody(body) {
  if (!body || typeof body.helpful !== 'boolean') {
    throw new AppError(
      'VALIDATION_ERROR',
      'Geri bildirim gövdesi { "helpful": true | false } biçiminde olmalıdır.',
      400
    );
  }
  return body.helpful;
}

export default {
  validateIncidentContent,
  validateIdParam,
  validateFeedbackBody,
};
