import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';
import {
  ImageFile,
  ImageStorage,
  StoredImage,
} from '../../core/application/services/image-storage.service';
import { validateImage } from './image-validation';

/**
 * 本地磁盘存储（默认）。适合单机部署，
 * 容器里需要把 uploads 目录挂成持久卷，否则重建容器会丢图。
 */
@Injectable()
export default class LocalImageStorage implements ImageStorage {
  private readonly uploadDir =
    process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads');

  async store(file: ImageFile): Promise<StoredImage> {
    const matched = validateImage(file);

    // 文件名完全由服务端生成：不用客户端名，杜绝路径穿越与覆盖
    const filename = `${randomUUID()}.${matched.ext}`;

    await fs.mkdir(this.uploadDir, { recursive: true });
    await fs.writeFile(join(this.uploadDir, filename), file.buffer, {
      mode: 0o644,
    });

    return { url: `/uploads/${filename}` };
  }
}
