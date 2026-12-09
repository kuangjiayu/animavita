import { Global, Module } from '@nestjs/common';
import { CONTENT_MODERATION } from '../core/application/services/content-moderation.service';
import KeywordModerationProvider from '../infra/services/keyword-moderation.provider';
import HttpModerationProvider from '../infra/services/http-moderation.provider';

/**
 * 内容审核实现的选择：
 * - 未配置 CONTENT_MODERATION_URL → 本地关键词黑名单
 * - 配置了 → 调用外部内容安全服务
 * 设为 @Global，帖子与评论模块直接用，不必各自 import。
 */
@Global()
@Module({
  providers: [
    KeywordModerationProvider,
    HttpModerationProvider,
    {
      provide: CONTENT_MODERATION,
      useFactory: (
        keyword: KeywordModerationProvider,
        http: HttpModerationProvider,
      ) =>
        process.env.CONTENT_MODERATION_URL?.trim() ? http : keyword,
      inject: [KeywordModerationProvider, HttpModerationProvider],
    },
  ],
  exports: [CONTENT_MODERATION],
})
export class ModerationModule {}
