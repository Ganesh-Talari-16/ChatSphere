import multer from 'multer';
import { BadRequestError } from '@chatsphere/utils';

const storage = multer.memoryStorage();

const fileFilter = (req: any, file: Express.Multer.File, callback: multer.FileFilterCallback) => {
  // Allow all common types: images, audios, videos, zip, pdf, text, word docs
  const allowedMimeTypes = [
    /^image\//,
    /^audio\//,
    /^video\//,
    'application/pdf',
    'application/zip',
    'application/x-zip-compressed',
    'application/octet-stream',
    'text/plain',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ];

  const isAllowed = allowedMimeTypes.some((type) => {
    if (type instanceof RegExp) {
      return type.test(file.mimetype);
    }
    return type === file.mimetype;
  });

  if (!isAllowed) {
    return callback(new BadRequestError('Unsupported file type'));
  }
  callback(null, true);
};

export const uploadAttachmentMiddleware = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 25 * 1024 * 1024, // maximum absolute limit is 25MB (for videos/documents)
  },
}).single('file');

export const validateFileSize = (file: Express.Multer.File) => {
  if (file.mimetype.startsWith('image/')) {
    if (file.size > 5 * 1024 * 1024) {
      throw new BadRequestError('Image file size must be less than 5MB');
    }
  } else if (file.mimetype.startsWith('audio/')) {
    if (file.size > 10 * 1024 * 1024) {
      throw new BadRequestError('Audio file size must be less than 10MB');
    }
  } else {
    if (file.size > 25 * 1024 * 1024) {
      throw new BadRequestError('File size must be less than 25MB');
    }
  }
};
