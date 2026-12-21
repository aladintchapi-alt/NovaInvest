import multer from 'multer';
import { AppError } from './errorHandler.js';

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const storage = multer.memoryStorage();

export const uploadImage = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      cb(
        new AppError(
          'Only JPEG, PNG, WEBP, and GIF images are allowed.',
          400,
          'INVALID_IMAGE_TYPE',
        ),
      );
      return;
    }
    cb(null, true);
  },
});
