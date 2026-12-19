import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import * as cookieParser from 'cookie-parser';
import { AppModule } from './modules/app.module';
import { ErrorMapperInterceptor } from './infra/interceptors/error-mapper.interceptor';

/**
 * 生产环境允许的来源：CORS_ORIGIN 支持逗号分隔（多个域名）。
 * 本地开发不设置时退回 *，方便直接跑；上线必须显式配置。
 */
function resolveCorsOrigin(): string | string[] | boolean {
  const raw = process.env.CORS_ORIGIN?.trim();

  if (!raw) return true; // 开发默认放开

  const origins = raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return origins.length > 0 ? origins : true;
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  app.use(cookieParser());
  app.useGlobalInterceptors(new ErrorMapperInterceptor());
  app.enableCors({ origin: resolveCorsOrigin(), credentials: true });

  // 让 SIGTERM 触发 onModuleDestroy，容器重启时不会硬切连接
  app.enableShutdownHooks();

  // 本地图片静态托管：只读目录，不加 index，避免被当成网页目录浏览
  app.useStaticAssets(
    process.env.UPLOAD_DIR ?? join(process.cwd(), 'uploads'),
    {
      prefix: '/uploads/',
      index: false,
      maxAge: '7d',
    },
  );

  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
bootstrap();
