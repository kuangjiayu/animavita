import { Injectable } from '@nestjs/common';
import { ContentModerationProvider } from '../../core/application/services/content-moderation.service';
import { EntityError } from '../../core/domain/errors';

type Verdict = {
  pass: boolean;
  reason?: string;
};

/**
 * 调用外部内容安全服务（自建或云厂商的 HTTP 接口）。
 *
 * 约定协议：POST CONTENT_MODERATION_URL
 *   body: { text } 或 { imageUrl }
 *   200: { pass: true } 或 { pass: false, reason: '...' }
 *
 * 未配置 URL 或服务不可用时的行为由 CONTENT_MODERATION_FAIL_OPEN 控制：
 * - 未设置或 true：放行并打日志，本地开发用这个，避免审核服务故障导致无法发布
 * - false：拒绝发布。生产编排默认是 false
 */
@Injectable()
export default class HttpModerationProvider
  implements ContentModerationProvider
{
  private readonly url = process.env.CONTENT_MODERATION_URL?.trim();
  private readonly apiKey = process.env.CONTENT_MODERATION_KEY?.trim();
  private readonly failOpen =
    process.env.CONTENT_MODERATION_FAIL_OPEN !== 'false';

  async checkText(text: string): Promise<void> {
    await this.check({ text });
  }

  async checkImages(imageUrls: string[]): Promise<void> {
    for (const imageUrl of imageUrls) {
      await this.check({ imageUrl });
    }
  }

  private async check(payload: Record<string, string>): Promise<void> {
    if (!this.url) {
      if (this.failOpen) {
        console.warn(
          '[moderation] CONTENT_MODERATION_URL 未配置，跳过外部审核',
        );
        return;
      }

      throw new EntityError('内容审核服务未配置');
    }

    try {
      const response = await fetch(this.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey ? { Authorization: `Bearer ${this.apiKey}` } : {}),
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`审核服务返回 ${response.status}`);
      }

      const verdict = (await response
        .json()
        .catch(() => null)) as Verdict | null;

      if (verdict && verdict.pass === false) {
        throw new EntityError(
          `内容未通过审核：${verdict.reason ?? '疑似违规内容'}`,
        );
      }
    } catch (error) {
      // 审核判定不通过属于业务错误，直接向上抛
      if (error instanceof EntityError) throw error;

      if (this.failOpen) {
        console.warn(
          '[moderation] 审核服务不可用，已放行:',
          (error as Error).message,
        );
        return;
      }

      throw new EntityError('内容审核服务暂时不可用，请稍后再试');
    }
  }
}
