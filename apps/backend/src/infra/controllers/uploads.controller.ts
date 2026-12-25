import {
  Controller,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { Inject } from '@nestjs/common';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import {
  IMAGE_STORAGE,
  ImageStorage,
} from '../../core/application/services/image-storage.service';
import { IMAGE_UPLOAD_MAX_BYTES } from '@animavita/types';

const MAX_BYTES = IMAGE_UPLOAD_MAX_BYTES;

@Controller('api/v1/uploads')
export class UploadsController {
  constructor(@Inject(IMAGE_STORAGE) private readonly storage: ImageStorage) {}

  /**
   * 图片上传（本地存储版）。
   * - 只收图片，5MB 上限，单文件
   * - memoryStorage 先把文件读进内存，校验文件头后再落盘，避免把恶意文件写进磁盘
   */
  @Post('image')
  @UseGuards(AccessTokenGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: memoryStorage(),
      limits: { fileSize: MAX_BYTES, files: 1 },
    }),
  )
  async uploadImage(@UploadedFile() file: Express.Multer.File) {
    return this.storage.store({
      buffer: file.buffer,
      mimetype: file.mimetype,
      size: file.size,
      originalName: file.originalname,
    });
  }
}
