import AppError from '../utils/AppError.js';
import { validateAndDecodeTextFile, sanitizeUploadedFilename } from '../services/logFileValidationService.js';

export async function uploadLogFile(req, res) {
  if (!req.file) {
    throw new AppError('FILE_REQUIRED', 'Yüklenecek bir dosya seçilmedi.', 400);
  }

  const content = validateAndDecodeTextFile(req.file.buffer);
  const filename = sanitizeUploadedFilename(req.file.originalname);

  res.status(200).json({
    filename,
    size: req.file.size,
    content,
  });
}

export default { uploadLogFile };
