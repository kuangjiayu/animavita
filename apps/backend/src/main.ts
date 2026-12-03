import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './modules/app.module';
import { ErrorMapperInterceptor } from './infra/interceptors/error-mapper.interceptor';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.useGlobalInterceptors(new ErrorMapperInterceptor());
  app.enableCors();

  // 本地图片静态托管：只读目录，不加 index，避免被当成网页目录浏览
  app.useStaticAssets(process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads'), {
    prefix: '/uploads/',
    index: false,
  });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
