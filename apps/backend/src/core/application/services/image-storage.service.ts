export const IMAGE_STORAGE = 'IMAGE_STORAGE';

export type ImageFile = {
  buffer: Buffer;
  mimetype: string;
  size: number;
  originalName?: string;
};

export type StoredImage = {
  /** 可直接放进 <img src> 的地址：本地是 /uploads/xxx，对象存储是完整 URL */
  url: string;
};

/**
 * 图片存储端口。当前有两种实现：
 * - 本地磁盘（默认，单机可用）
 * - S3 兼容对象存储（配了 AWS_S3_BUCKET_NAME 后启用）
 */
export interface ImageStorage {
  store(file: ImageFile): Promise<StoredImage>;
}
