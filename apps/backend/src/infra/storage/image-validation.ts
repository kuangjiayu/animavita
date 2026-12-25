import { EntityError } from '../../core/domain/errors';
import { ImageFile } from '../../core/application/services/image-storage.service';
import { IMAGE_UPLOAD_MAX_BYTES } from '@animavita/types';

export const MAX_IMAGE_BYTES = IMAGE_UPLOAD_MAX_BYTES;

type Signature = {
  ext: string;
  mime: string;
  test: (buffer: Buffer) => boolean;
};

/**
 * 魔数白名单。只认浏览器能安全展示的位图，
 * SVG 可内嵌 script，即使作为图片也可能执行，一律拒绝。
 */
const SIGNATURES: Signature[] = [
  {
    ext: 'jpg',
    mime: 'image/jpeg',
    test: (b) =>
      b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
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

/**
 * 上传前的统一校验：大小、真实格式（看文件头而不是扩展名/客户端 MIME）。
 * 本地存储与对象存储共用，避免两条路径的安全策略不一致。
 */
export function validateImage(file: ImageFile): Signature {
  if (!file || !file.buffer) {
    throw new EntityError('No file uploaded');
  }

  if (file.size > MAX_IMAGE_BYTES) {
    throw new EntityError('File is larger than 5MB');
  }

  if (file.mimetype && !file.mimetype.startsWith('image/')) {
    throw new EntityError('Only image uploads are allowed');
  }

  const matched = SIGNATURES.find((signature) => signature.test(file.buffer));

  if (!matched) {
    throw new EntityError(
      'Unsupported image format. Allowed: jpg, png, gif, webp',
    );
  }

  return matched;
}
