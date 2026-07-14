import multer from 'multer';
import AppError from '../utils/AppError.js';

const MAX_FILE_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB
const ALLOWED_EXTENSIONS = ['.txt', '.log'];

function hasAllowedExtension(filename) {
  const lower = String(filename || '').toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

// Dosya diske asla yazılmaz; yalnızca bellekte (RAM) buffer olarak tutulur.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!hasAllowedExtension(file.originalname)) {
      cb(new AppError('INVALID_FILE_EXTENSION', 'Yalnızca .txt ve .log dosyaları yüklenebilir.', 400));
      return;
    }
    cb(null, true);
  },
});

/**
 * multer'ın tek dosya ('file' alanı) yükleme middleware'ini sarmalar ve
 * hatalarını standart AppError/hata koduna dönüştürür.
 */
export function handleSingleFileUpload(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (!err) return next();

    if (err instanceof AppError) return next(err);

    if (err.code === 'LIMIT_FILE_SIZE') {
      return next(new AppError('FILE_TOO_LARGE', 'Dosya boyutu 2 MB sınırını aşıyor.', 400));
    }
    if (err.code === 'LIMIT_UNEXPECTED_FILE' || err.code === 'LIMIT_FILE_COUNT') {
      return next(new AppError('UPLOAD_ERROR', 'Yalnızca tek bir dosya yüklenebilir.', 400));
    }
    return next(new AppError('UPLOAD_ERROR', 'Dosya yüklenirken bir hata oluştu.', 400));
  });
}

export default { handleSingleFileUpload };
