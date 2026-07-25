import { v2 as cloudinary } from 'cloudinary';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import fs from 'fs';
import path from 'path';
import { logger } from '../utils/logger.js';

// Setup Cloudinary if credentials are configured
const isCloudinaryConfigured = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
  logger.info('☁️ Storage Service: Cloudinary configured successfully.');
}

// Setup AWS S3 if credentials are configured
const isS3Configured = !!(
  process.env.AWS_ACCESS_KEY_ID &&
  process.env.AWS_SECRET_ACCESS_KEY &&
  process.env.AWS_S3_BUCKET
);

let s3Client: S3Client | null = null;
if (isS3Configured) {
  s3Client = new S3Client({
    region: process.env.AWS_REGION || 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    },
  });
  logger.info('📦 Storage Service: AWS S3 configured successfully.');
}

if (!isCloudinaryConfigured && !isS3Configured) {
  logger.info('📂 Storage Service: Falling back to local disk uploads directory.');
}

export class StorageService {
  async uploadFile(
    file: Express.Multer.File,
  ): Promise<{ url: string; name: string; size: number }> {
    // 1. AWS S3 Storage Handler
    if (isS3Configured && s3Client) {
      const bucketName = process.env.AWS_S3_BUCKET || '';
      const fileKey = `${Date.now()}_${path.basename(file.originalname)}`;
      const fileBuffer = file.buffer ? file.buffer : fs.readFileSync(file.path);

      await s3Client.send(
        new PutObjectCommand({
          Bucket: bucketName,
          Key: fileKey,
          Body: fileBuffer,
          ContentType: file.mimetype,
        }),
      );

      const region = process.env.AWS_REGION || 'us-east-1';
      const url = `https://${bucketName}.s3.${region}.amazonaws.com/${fileKey}`;
      return {
        url,
        name: file.originalname,
        size: file.size,
      };
    }

    // 2. Cloudinary Storage Handler
    if (isCloudinaryConfigured) {
      return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder: 'chatsphere_attachments',
            resource_type: 'auto',
          },
          (error, result) => {
            if (error) {
              logger.error('Cloudinary upload failure', error);
              return reject(error);
            }
            resolve({
              url: result?.secure_url || '',
              name: file.originalname,
              size: file.size,
            });
          },
        );

        if (file.buffer) {
          uploadStream.end(file.buffer);
        } else {
          fs.createReadStream(file.path).pipe(uploadStream);
        }
      });
    }

    // 3. Local Disk Storage Fallback
    const localDir = path.join(process.cwd(), 'public', 'uploads');
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }

    const uniqueName = `${Date.now()}_${file.originalname.replace(/\s+/g, '_')}`;
    const destinationPath = path.join(localDir, uniqueName);

    if (file.buffer) {
      fs.writeFileSync(destinationPath, file.buffer);
    } else if (file.path) {
      fs.copyFileSync(file.path, destinationPath);
      // cleanup temp file created by multer if using diskStorage
      try {
        fs.unlinkSync(file.path);
      } catch (err) {
        logger.error('Failed to delete multer temporary file', err);
      }
    } else {
      throw new Error('No file contents found to upload');
    }

    // Return reference link served via express.static on `/uploads/`
    const fileUrl = `/uploads/${uniqueName}`;
    return {
      url: fileUrl,
      name: file.originalname,
      size: file.size,
    };
  }
}

export const storageService = new StorageService();
