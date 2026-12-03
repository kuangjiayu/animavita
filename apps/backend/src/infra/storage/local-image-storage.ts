import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import { join } from 'path';
import { EntityError } from '../../core/domain/errors';

const MAX_BYTES = 5 * 1024 * 1024; // 5MB

/**
 * 魔数（magic bytes）→ 扩展名。
 * 只认这四种位图，SVG/GIF 动画之外的脚本型格式一律拒绝：
 * SVG 可以内嵌 <script>，即使作为图片也可能在部分浏览器里执行。
 */
const SIGNATURES: { ext: string; mime: string; test: (b: Buffer) => boolean }[] = [
  {
    ext: 'jpg',
    mime: 'image/jpeg',
    test: (b) => b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  },
  {
    ext: 'png',
    mime: 'image/png',
    test: (b) =>
      b.length > 8 &&
      b[0] === 0x89 &&
      b[1] === 0x50 &&
      b[2] === 0x4e &&
      b[3] === 0x47,
  },
  {
    ext: 'gif',
    mime: 'image/gif',
    test: (b) => b.length > 6 && b.subarray(0, 3).toString('ascii') === 'GIF',
  },
  {
    ext: 'webp',
    mime: 'image/webp',
    test: (b) =>
      b.length > 12 &&
      b.subarray(0, 4).toString('ascii') === 'RIFF' &&
      b.subarray(8, 12).toString('ascii') === 'WEBP',
  },
];

@Injectable()
export class LocalImageStorage {
  private readonly uploadDir =
    process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads');

  async store(file: Express.Multer.File): Promise<{ url: string }> {
    if (!file) {
      throw new EntityError('No file uploaded');
    }

    if (file.size > MAX_BYTES) {
      throw new EntityError('File is larger than 5MB');
    }

    // 1) 内容优先：不看扩展名和客户端声明的 MIME，直接看文件头
    const matched = SIGNATURES.find((signature) => signature.test(file.buffer));

    if (!matched) {
      throw new EntityError(
        'Unsupported image format. Allowed: jpg, png, gif, webp',
      );
    }

    // 2) 客户端声明的类型如果明确不属于图片，直接拒绝（双保险）
    if (file.mimetype && !file.mimetype.startsWith('image/')) {
      throw new EntityError('Only image uploads are allowed');
    }

    // 3) 文件名完全由服务端生成：不用客户端名，杜绝路径穿越与覆盖
    const filename = `${randomUUID()}.${matched.ext}`;

    await fs.mkdir(this.uploadDir, { recursive: true });
    await fs.writeFile(join(this.uploadDir, filename), file.buffer, {
      mode: 0o644,
    });

    return { url: `/uploads/${filename}` };
  }
}
