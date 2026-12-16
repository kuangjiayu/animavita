import { promises as fs } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import TencentModerationProvider, {
  TencentClients,
  TencentModerationOptions,
  tencentConfigured,
} from './tencent-moderation.provider';

describe('TencentModerationProvider', () => {
  const textClient = { TextModeration: jest.fn() };
  const imageClient = { ImageModeration: jest.fn() };

  const baseOptions: TencentModerationOptions = {
    region: 'ap-guangzhou',
    failOpen: true,
    uploadDir: join(tmpdir(), 'animavita-moderation-test'),
  };

  function createProvider(
    overrides: Partial<TencentModerationOptions> = {},
    clients: TencentClients = {
      text: textClient,
      image: imageClient,
    },
  ) {
    return new TencentModerationProvider(clients, {
      ...baseOptions,
      ...overrides,
    });
  }

  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('checkText', () => {
    it('passes normal text and encodes it as base64', async () => {
      textClient.TextModeration.mockResolvedValue({ Suggestion: 'Pass' });

      await expect(
        createProvider().checkText('今天天气不错'),
      ).resolves.toBeUndefined();

      expect(textClient.TextModeration).toHaveBeenCalledWith({
        Content: Buffer.from('今天天气不错', 'utf8').toString('base64'),
      });
    });

    it('rejects blocked text with a readable label', async () => {
      textClient.TextModeration.mockResolvedValue({
        Suggestion: 'Block',
        Label: 'Ad',
      });

      await expect(createProvider().checkText('加微信')).rejects.toThrow(
        '内容未通过审核：广告',
      );
    });

    it('rejects review text instead of letting it through', async () => {
      textClient.TextModeration.mockResolvedValue({
        Suggestion: 'Review',
        Label: 'Terror',
      });

      await expect(createProvider().checkText('...')).rejects.toThrow(
        '内容需要人工复核：暴恐',
      );
    });

    it('sends BizType when configured', async () => {
      textClient.TextModeration.mockResolvedValue({ Suggestion: 'Pass' });

      await createProvider({ textBizType: 'animavita-text' }).checkText('hi');

      expect(textClient.TextModeration).toHaveBeenCalledWith({
        Content: Buffer.from('hi', 'utf8').toString('base64'),
        BizType: 'animavita-text',
      });
    });

    it('fails open when the API errors', async () => {
      textClient.TextModeration.mockRejectedValue(new Error('network down'));

      await expect(createProvider().checkText('hi')).resolves.toBeUndefined();
      expect(console.warn).toHaveBeenCalled();
    });

    it('fails closed when configured', async () => {
      textClient.TextModeration.mockRejectedValue(new Error('network down'));

      await expect(
        createProvider({ failOpen: false }).checkText('hi'),
      ).rejects.toThrow('内容审核服务暂时不可用，请稍后再试');
    });
  });

  describe('tencentConfigured', () => {
    const originalId = process.env.TENCENT_SECRET_ID;
    const originalKey = process.env.TENCENT_SECRET_KEY;

    afterEach(() => {
      if (originalId === undefined) delete process.env.TENCENT_SECRET_ID;
      else process.env.TENCENT_SECRET_ID = originalId;

      if (originalKey === undefined) delete process.env.TENCENT_SECRET_KEY;
      else process.env.TENCENT_SECRET_KEY = originalKey;
    });

    it('requires both id and key', () => {
      process.env.TENCENT_SECRET_ID = 'id';
      process.env.TENCENT_SECRET_KEY = 'key';

      expect(tencentConfigured()).toBe(true);

      delete process.env.TENCENT_SECRET_KEY;

      expect(tencentConfigured()).toBe(false);
    });
  });

  describe('checkImages', () => {
    it('sends a public image as FileUrl', async () => {
      imageClient.ImageModeration.mockResolvedValue({ Suggestion: 'Pass' });

      await createProvider().checkImages(['https://cdn.example.com/a.png']);

      expect(imageClient.ImageModeration).toHaveBeenCalledWith({
        FileUrl: 'https://cdn.example.com/a.png',
      });
    });

    it('reads a local /uploads image as base64', async () => {
      const dir = await fs.mkdtemp(join(tmpdir(), 'animavita-mod-'));
      const content = Buffer.from([1, 2, 3, 4]);
      await fs.writeFile(join(dir, 'pet.png'), content);

      imageClient.ImageModeration.mockResolvedValue({ Suggestion: 'Pass' });

      try {
        await createProvider({ uploadDir: dir }).checkImages([
          '/uploads/pet.png',
        ]);

        expect(imageClient.ImageModeration).toHaveBeenCalledWith({
          FileContent: content.toString('base64'),
        });
      } finally {
        await fs.rm(dir, { recursive: true, force: true });
      }
    });

    it('rejects blocked images', async () => {
      imageClient.ImageModeration.mockResolvedValue({
        Suggestion: 'Block',
        Label: 'Porn',
      });

      await expect(
        createProvider().checkImages(['https://cdn.example.com/a.png']),
      ).rejects.toThrow('内容未通过审核：色情');
    });

    it('skips a missing local file when failing open', async () => {
      await createProvider().checkImages(['/uploads/missing.png']);

      expect(imageClient.ImageModeration).not.toHaveBeenCalled();
      expect(console.warn).toHaveBeenCalled();
    });

    it('rejects a missing local file when failing closed', async () => {
      await expect(
        createProvider({ failOpen: false }).checkImages([
          '/uploads/missing.png',
        ]),
      ).rejects.toThrow('图片文件不存在，暂时无法审核');
    });

    it('checks all images, not just the first one', async () => {
      imageClient.ImageModeration.mockResolvedValue({ Suggestion: 'Pass' });

      await createProvider().checkImages([
        'https://cdn.example.com/a.png',
        'https://cdn.example.com/b.png',
      ]);

      expect(imageClient.ImageModeration).toHaveBeenCalledTimes(2);
    });
  });
});
