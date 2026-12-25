import { Injectable } from '@nestjs/common';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { randomUUID } from 'crypto';
import {
  ImageFile,
  ImageStorage,
  StoredImage,
} from '../../core/application/services/image-storage.service';
import { validateImage } from './image-validation';

/**
 * S3 兼容对象存储（AWS S3 / 阿里 OSS / 腾讯 COS / MinIO）。
 * 配置 AWS_S3_BUCKET_NAME 后由 StorageModule 自动切换到这个实现。
 *
 * 需要的环境变量：
 *   AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
 *   AWS_S3_BUCKET_NAME
 *   AWS_ENDPOINT（可选，MinIO / LocalStack 用）
 *   S3_PUBLIC_BASE_URL（可选，自定义访问域名 / CDN；不配则用 path-style 地址）
 */
@Injectable()
export default class S3ImageStorage implements ImageStorage {
  private readonly client = new S3Client({
    region: process.env.AWS_REGION ?? 'us-east-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? '',
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? '',
    },
    ...(process.env.AWS_ENDPOINT
      ? { endpoint: process.env.AWS_ENDPOINT, forcePathStyle: true }
      : {}),
  });

  private readonly bucket = process.env.AWS_S3_BUCKET_NAME ?? '';

  async store(file: ImageFile): Promise<StoredImage> {
    const matched = validateImage(file);

    const key = `uploads/${randomUUID()}.${matched.ext}`;

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: file.buffer,
        ContentType: matched.mime,
        // 图片是公开资源，允许浏览器直接访问
        CacheControl: 'public, max-age=604800',
        ...(process.env.S3_ACL
          ? { ACL: process.env.S3_ACL as 'public-read' }
          : {}),
      }),
    );

    return { url: this.publicUrl(key) };
  }

  private publicUrl(key: string): string {
    const base = process.env.S3_PUBLIC_BASE_URL?.replace(/\/$/, '');

    if (base) return `${base}/${key}`;

    const endpoint = process.env.AWS_ENDPOINT?.replace(/\/$/, '');

    if (endpoint) return `${endpoint}/${this.bucket}/${key}`;

    return `https://${this.bucket}.s3.${
      process.env.AWS_REGION ?? 'us-east-1'
    }.amazonaws.com/${key}`;
  }
}
