import path from 'path';
import dotenv from 'dotenv';
import { FILE_UPLOAD_QUEUE_NAME } from '../common/constant';

dotenv.config({ path: path.resolve(process.cwd(), 'src', '.env') });

export const port = process.env.PORT || 3005;

export const frontendUrl = process.env.FRONTEND_URL;
export const backendApiBase = process.env.BACKEND_API_BASE;
export const node_env = process.env.NODE_ENV;

export const dbConfig = {
  host: process.env.DB_HOST,
  dialect: process.env.DB_DIALECT || 'postgres',
  database: process.env.DB_NAME,
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  logging: process.env.DB_LOGGING === 'true',
  port: process.env.DB_PORT,
  sync: process.env.DB_SYNC === 'yes' || process.env.DB_SYNC === 'true',
  alter: process.env.DB_ALTER === 'true' || process.env.DB_ALTER === 'yes',
};

export const authConfig = {
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_SECRET_REFRESH: process.env.JWT_SECRET_REFRESH,
  JWT_ACCESS_EXPIRY: process.env.JWT_ACCESS_EXPIRY,
  JWT_REFRESH_EXPIRY: process.env.JWT_REFRESH_EXPIRY,
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID,
  BYPASS_SECRET: process.env.BYPASS_SECRET,
};

export const redisConfig = {
  host: process.env.REDIS_HOST,
  port: Number(process.env.REDIS_PORT),
  password: process.env.REDIS_PASSWORD,
};

export const fileUploadQueueName: string =
  process.env.FILE_UPLOAD_QUEUE_NAME ||
  process.env.REDIS_QUEUE_NAME_DEVELOPMENT ||
  FILE_UPLOAD_QUEUE_NAME;

export const redisQueueName =
  process.env.NODE_ENV === 'production'
    ? process.env.REDIS_QUEUE_NAME_PRODUCTION
    : process.env.REDIS_QUEUE_NAME_DEVELOPMENT;

export const awsConfig = {
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  region: process.env.AWS_REGION,
  bucketName: process.env.S3_BUCKET_NAME,
};

export const multerConfig = {
  maxFieldSize: process.env.MULTER_FIELD_SIZE || 10 * 1024 * 1024,
  maxFieldNameSize: process.env.MULTER_FIELD_NAME_SIZE || 100,
  maxFileSize: process.env.MULTER_FILE_SIZE || 50 * 1024 * 1024,
  maxFiles: process.env.MULTER_FILES_LIMIT || 10,
  maxParts: process.env.MULTER_PARTS_LIMIT || 100,
  maxHeaderPairs: process.env.MULTER_HEADER_PAIRS_LIMIT || 200,
};

export const nodemailerConfig = {
  host: process.env.MAIL_HOST,
  port: process.env.MAIL_PORT,
  secure: process.env.MAIL_SECURE === 'true',
  auth: {
    user: process.env.MAIL_USERNAME,
    pass: process.env.MAIL_PASSWORD,
  },
};

export const mailFrom = {
  name: process.env.MAIL_FROM_NAME,
  address: process.env.MAIL_FROM_ADDRESS,
};

const defaultMaxDocumentBytes = 50 * 1024 * 1024;

export const cloudinaryConfig = {
  cloudName: process.env.CLOUDINARY_CLOUD_NAME,
  apiKey: process.env.CLOUDINARY_API_KEY,
  apiSecret: process.env.CLOUDINARY_API_SECRET,
  folder: process.env.CLOUDINARY_UPLOAD_FOLDER || 'rag-user-documents',
  maxFileBytes: Number(process.env.DOCUMENT_MAX_UPLOAD_BYTES) || defaultMaxDocumentBytes,
};