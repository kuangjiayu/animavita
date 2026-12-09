import { Global, Module } from '@nestjs/common';
import { CONTENT_MODERATION } from '../core/application/services/content-moderation.service';
import KeywordModerationProvider from '../infra/services/keyword-moderation.provider';
import HttpModerationProvider from '../infra/services/http-moderation.provider';
import {
  createTencentProvider,
  tencentConfigured,
} from '../infra/services/tencent-moderation.provider';

/**
 * 内容审核实现的选择（优先级从高到低）：
 * - 配了 TENCENT_SECRET_ID / TENCENT_SECRET_KEY → 腾讯云 TMS + IMS
 * - 配了 CONTENT_MODERATION_URL → 通用 HTTP 审核服务
 * - 都没有 → 本地关键词黑名单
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
      ) => {
        if (tencentConfigured()) return createTencentProvider();

        if (process.env.CONTENT_MODERATION_URL?.trim()) return http;

        return keyword;
      },
      inject: [KeywordModerationProvider, HttpModerationProvider],
    },
  ],
  exports: [CONTENT_MODERATION],
})
export class ModerationModule {}
