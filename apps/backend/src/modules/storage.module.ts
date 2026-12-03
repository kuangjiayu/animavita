import { Module } from '@nestjs/common';
import { S3StorageProvider } from '../infra/services/s3-storage-provider';
import { UploadController } from '../infra/controllers/upload.controller';
import { UploadsController } from '../infra/controllers/uploads.controller';
import { LocalImageStorage } from '../infra/storage/local-image-storage';
import { STORAGE_PROVIDER } from '../core/application/services/storage-provider.service';

@Module({
  controllers: [UploadController, UploadsController],
  providers: [
    {
      provide: STORAGE_PROVIDER,
      useClass: S3StorageProvider,
    },
    LocalImageStorage,
  ],
  exports: [STORAGE_PROVIDER],
})
export class StorageModule {}
