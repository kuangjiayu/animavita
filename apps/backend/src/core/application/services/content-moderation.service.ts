/**
 * 内容审核端口：默认实现是关键词黑名单，
 * 配置 CONTENT_MODERATION_URL 后切换为调用外部内容安全服务。
 */
export const CONTENT_MODERATION = 'CONTENT_MODERATION';

export interface ContentModerationProvider {
  /** 文本审核：不通过时抛 EntityError(422) */
  checkText(text: string): Promise<void>;
  /** 图片审核：不通过时抛 EntityError(422) */
  checkImages(imageUrls: string[]): Promise<void>;
}
