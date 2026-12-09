import { promises as fs } from 'fs';
import { basename, join } from 'path';
import { ims } from 'tencentcloud-sdk-nodejs-ims';
import { tms } from 'tencentcloud-sdk-nodejs-tms';
import { ContentModerationProvider } from '../../core/application/services/content-moderation.service';
import { EntityError } from '../../core/domain/errors';

type TextResponse = {
  Suggestion?: string;
  Label?: string;
  SubLabel?: string;
  Keywords?: string[];
  RequestId?: string;
};

type ImageResponse = {
  Suggestion?: string;
  Label?: string;
  SubLabel?: string;
  RequestId?: string;
};

/** 只依赖真正用到的两个方法，方便单测注入 mock */
export type TencentTextClient = {
  TextModeration(request: {
    Content: string;
    BizType?: string;
    DataId?: string;
  }): Promise<TextResponse>;
};

export type TencentImageClient = {
  ImageModeration(request: {
    FileContent?: string;
    FileUrl?: string;
    BizType?: string;
    DataId?: string;
  }): Promise<ImageResponse>;
};

export type TencentClients = {
  text: TencentTextClient;
  image: TencentImageClient;
};

export type TencentModerationOptions = {
  region: string;
  textBizType?: string;
  imageBizType?: string;
  failOpen: boolean;
  uploadDir: string;
};

/** base64 后要小于 10MB，按原始 7MB 留安全余量 */
const MAX_IMAGE_BYTES = 7 * 1024 * 1024;

const LABEL_TEXT: Record<string, string> = {
  Normal: '正常',
  Porn: '色情',
  Sexy: '低俗',
  Abuse: '辱骂',
  Ad: '广告',
  Illegal: '违法',
  Terror: '暴恐',
  Polity: '涉政',
};

export function tencentConfigured(): boolean {
  return Boolean(
    process.env.TENCENT_SECRET_ID?.trim() &&
      process.env.TENCENT_SECRET_KEY?.trim(),
  );
}

export function readTencentOptions(): TencentModerationOptions {
  return {
    region: process.env.TENCENT_REGION?.trim() || 'ap-guangzhou',
    textBizType: process.env.TENCENT_TMS_BIZ_TYPE?.trim() || undefined,
    imageBizType: process.env.TENCENT_IMS_BIZ_TYPE?.trim() || undefined,
    failOpen: process.env.CONTENT_MODERATION_FAIL_OPEN !== 'false',
    uploadDir: process.env.UPLOAD_DIR?.trim() || join(process.cwd(), 'uploads'),
  };
}

export function createTencentClients(): TencentClients {
  const config = {
    credential: {
      secretId: process.env.TENCENT_SECRET_ID ?? '',
      secretKey: process.env.TENCENT_SECRET_KEY ?? '',
    },
    region: readTencentOptions().region,
    // 审核是同步接口，5 秒还没返回就按故障处理
    profile: { httpProfile: { reqTimeout: 5 } },
  };

  return {
    text: new tms.v20201229.Client(config) as unknown as TencentTextClient,
    image: new ims.v20201229.Client(config) as unknown as TencentImageClient,
  };
}

export function createTencentProvider(): TencentModerationProvider {
  return new TencentModerationProvider(
    createTencentClients(),
    readTencentOptions(),
  );
}

/**
 * 腾讯云内容安全（TMS 文本 + IMS 图片）。
 *
 * - 文本：UTF-8 文本转 base64 调 TextModeration
 * - 图片：http(s) 走 FileUrl；本地 /uploads/xxx 读文件转 base64 走 FileContent
 *   （腾讯云限制 FileContent base64 后 <10MB，当前上传上限 5MB 足够）
 * - Block / Review 都按不通过处理，避免需要人工复审的内容直接发布
 * - 服务故障时按 CONTENT_MODERATION_FAIL_OPEN 决定放行还是拒绝
 */
export default class TencentModerationProvider
  implements ContentModerationProvider
{
  constructor(
    private readonly clients: TencentClients,
    private readonly options: TencentModerationOptions,
  ) {}

  async checkText(text: string): Promise<void> {
    if (!text?.trim()) return;

    await this.safeCheck('文本', async () => {
      const response = await this.clients.text.TextModeration({
        Content: Buffer.from(text, 'utf8').toString('base64'),
        ...(this.options.textBizType
          ? { BizType: this.options.textBizType }
          : {}),
      });

      this.assertPass(response, 'text');
    });
  }

  async checkImages(imageUrls: string[]): Promise<void> {
    if (!imageUrls?.length) return;

    await Promise.all(imageUrls.map((url) => this.checkImage(url)));
  }

  private async checkImage(imageUrl: string): Promise<void> {
    let payload: { FileContent?: string; FileUrl?: string };

    if (/^https?:\/\//i.test(imageUrl)) {
      payload = { FileUrl: imageUrl };
    } else {
      const content = await this.readLocalImage(imageUrl);

      // fail-open 且本地文件缺失时直接跳过，不发一个空内容给腾讯云
      if (!content) return;

      payload = { FileContent: content };
    }

    await this.safeCheck('图片', async () => {
      const response = await this.clients.image.ImageModeration({
        ...payload,
        ...(this.options.imageBizType
          ? { BizType: this.options.imageBizType }
          : {}),
      });

      this.assertPass(response, 'image');
    });
  }

  private async readLocalImage(imageUrl: string): Promise<string> {
    if (!imageUrl.startsWith('/uploads/')) {
      throw new EntityError('图片地址无法审核，请重新上传');
    }

    // 只取文件名，避免 ../ 之类的路径穿越
    const filePath = join(this.options.uploadDir, basename(imageUrl));

    let buffer: Buffer;

    try {
      buffer = await fs.readFile(filePath);
    } catch {
      if (this.options.failOpen) {
        console.warn(`[moderation] 本地图片不存在，跳过审核: ${filePath}`);
        return '';
      }

      throw new EntityError('图片文件不存在，暂时无法审核');
    }

    if (buffer.length > MAX_IMAGE_BYTES) {
      throw new EntityError('图片过大，暂时无法审核');
    }

    return buffer.toString('base64');
  }

  private assertPass(
    response: { Suggestion?: string; Label?: string },
    kind: 'text' | 'image',
  ) {
    if (
      response.Suggestion !== 'Block' &&
      response.Suggestion !== 'Review'
    ) {
      return;
    }

    const label = LABEL_TEXT[response.Label ?? ''] ?? response.Label ?? '';
    const action =
      response.Suggestion === 'Review' ? '需要人工复核' : '未通过审核';
    const suffix = label ? `：${label}` : '';

    throw new EntityError(`内容${action}${suffix}，请修改后再试`);
  }

  /** 审核服务自身故障时的统一处理：放行并记日志，或按配置拒绝 */
  private async safeCheck(label: string, check: () => Promise<void>) {
    try {
      await check();
    } catch (error) {
      if (error instanceof EntityError) throw error;

      if (this.options.failOpen) {
        console.warn(
          `[moderation] 腾讯云${label}审核失败，已放行:`,
          (error as Error).message,
        );
        return;
      }

      throw new EntityError('内容审核服务暂时不可用，请稍后再试');
    }
  }
}
