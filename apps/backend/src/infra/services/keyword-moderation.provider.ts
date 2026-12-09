import { Injectable } from '@nestjs/common';
import { ContentModerationProvider } from '../../core/application/services/content-moderation.service';
import { assertCleanText } from '../../core/domain/moderation/banned-words';

/**
 * 默认实现：本地关键词黑名单。
 * 不依赖外部服务，适合本地开发与小规模部署；图片不做审核。
 */
@Injectable()
export default class KeywordModerationProvider
  implements ContentModerationProvider
{
  async checkText(text: string): Promise<void> {
    assertCleanText(text);
  }

  async checkImages(imageUrls: string[]): Promise<void> {
    // 关键词方案无法审核图片，交给外部服务或人工复核
    void imageUrls;
  }
}
