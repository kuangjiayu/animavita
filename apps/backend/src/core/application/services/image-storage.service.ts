import type { UploadedImage } from '@animavita/types';

export const IMAGE_STORAGE = 'IMAGE_STORAGE';

export type ImageFile = {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalName?: string;
};

export type StoredImage = UploadedImage;

/**
 * 图片存储端口。当前有两种实现：
 * - 本地磁盘（默认，单机可用）
 * - S3 兼容对象存储（配了 AWS_S3_BUCKET_NAME 后启用）
 */
export interface ImageStorage {
  store(file: ImageFile): Promise<StoredImage>;
}
