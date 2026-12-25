import { EntityError } from '../errors';

/**
 * 基础内容审核：命中黑名单词直接拒绝发布。
 * 生产环境应接入专业内容安全服务（文本 + 图片），这里是最低成本的第一道闸门，
 * 覆盖公开平台上最常见的引流与违规内容。
 */
const BANNED_WORDS = [
  '加微信',
  '加V',
  '代购',
  '刷单',
  '兼职日结',
  '博彩',
  '赌博',
  '办证',
  '发票',
  '枪支',
  '毒品',
  '冰毒',
  '贷款秒批',
  '高利贷',
  '色情',
  '约炮',
  '裸聊',
];

/** 命中则抛 422；返回命中的词便于日志排查 */
export function assertCleanText(text: string): void {
  const normalized = (text ?? '').toLowerCase();
  const hit = BANNED_WORDS.find((word) =>
    normalized.includes(word.toLowerCase()),
  );

  if (hit) {
    throw new EntityError(`内容包含违规词「${hit}」，请修改后再发布`);
  }
}
