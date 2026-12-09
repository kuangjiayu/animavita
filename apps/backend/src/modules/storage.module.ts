import { Module } from '@nestjs/common';
import { S3StorageProvider } from '../infra/services/s3-storage-provider';
import { UploadController } from '../infra/controllers/upload.controller';
import { UploadsController } from '../infra/controllers/uploads.controller';
import LocalImageStorage from '../infra/storage/local-image-storage';
import S3ImageStorage from '../infra/storage/s3-image-storage';
import { STORAGE_PROVIDER } from '../core/application/services/storage-provider.service';
import { IMAGE_STORAGE } from '../core/application/services/image-storage.service';

@Module({
  controllers: [UploadController, UploadsController],
  providers: [
    {
      provide: STORAGE_PROVIDER,
      useClass: S3StorageProvider,
    },
    LocalImageStorage,
    S3ImageStorage,
    {
      // 配了 bucket 就走对象存储，否则本地磁盘
      provide: IMAGE_STORAGE,
      useFactory: (local: LocalImageStorage, s3: S3ImageStorage) =>
        process.env.AWS_S3_BUCKET_NAME?.trim() ? s3 : local,
      inject: [LocalImageStorage, S3ImageStorage],
    },
  ],
  exports: [STORAGE_PROVIDER],
})
export class StorageModule {}
