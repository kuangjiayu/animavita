export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
export const PHOTOS_LIMIT = 3;
export const MIN_PHOTOS_REQUIRED = 3;

/** Web multipart upload contract; the server also validates the file signature. */
export const IMAGE_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;
export const IMAGE_UPLOAD_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
] as const;

export type UploadedImage = {
  /** Relative `/uploads/...` in local mode, or an absolute object-storage URL. */
  url: string;
};

export type PresignedUrlRequest = {
  filename?: string;
  contentType?: string;
};

export type PresignedUrlResponse = {
  presignedUrl: string;
  fields: Record<string, string>;
  fileUrl: string;
  key: string;
  expiresIn: number;
  maxFileSize: number;
};

export type PresignedUrlsResponse = {
  uploads: PresignedUrlResponse[];
};
