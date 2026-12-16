import { createServer, Server } from 'http';
import { AddressInfo } from 'net';
import HttpModerationProvider from './http-moderation.provider';

/**
 * 用一个本地 HTTP 服务模拟内容安全接口，
 * 验证三种行为：判定违规、判定通过、服务不可用时的放行策略。
 */
describe('HttpModerationProvider', () => {
  let server: Server;
  let url: string;
  let lastPayload: unknown;

  beforeAll(async () => {
    server = createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => (body += chunk));
      req.on('end', () => {
        lastPayload = JSON.parse(body || '{}');
        const payload = lastPayload as { text?: string; imageUrl?: string };
        const offending =
          payload.text?.includes('违规') || payload.imageUrl?.includes('bad');

        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify(
            offending
              ? { pass: false, reason: '模拟判定不通过' }
              : { pass: true },
          ),
        );
      });
    });

    await new Promise<void>((resolve) => server.listen(0, resolve));
    const { port } = server.address() as AddressInfo;
    url = `http://127.0.0.1:${port}/check`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  beforeEach(() => {
    process.env.CONTENT_MODERATION_URL = url;
    delete process.env.CONTENT_MODERATION_FAIL_OPEN;
  });

  afterEach(() => {
    delete process.env.CONTENT_MODERATION_URL;
    delete process.env.CONTENT_MODERATION_FAIL_OPEN;
  });

  it('放行正常文本', async () => {
    const provider = new HttpModerationProvider();

    await expect(provider.checkText('今天天气不错')).resolves.toBeUndefined();
    expect(lastPayload).toEqual({ text: '今天天气不错' });
  });

  it('拒绝违规文本并带出原因', async () => {
    const provider = new HttpModerationProvider();

    await expect(provider.checkText('这是一段违规文本')).rejects.toThrow(
      '内容未通过审核',
    );
  });

  it('逐张审核图片', async () => {
    const provider = new HttpModerationProvider();

    await expect(
      provider.checkImages(['https://x/good.png']),
    ).resolves.toBeUndefined();
    await expect(provider.checkImages(['https://x/bad.png'])).rejects.toThrow(
      '内容未通过审核',
    );
  });

  it('审核服务不可用时默认放行（fail-open）', async () => {
    process.env.CONTENT_MODERATION_URL = 'http://127.0.0.1:1/check';
    const provider = new HttpModerationProvider();

    await expect(provider.checkText('随便一段话')).resolves.toBeUndefined();
  });

  it('关闭 fail-open 时拒绝发布', async () => {
    process.env.CONTENT_MODERATION_URL = 'http://127.0.0.1:1/check';
    process.env.CONTENT_MODERATION_FAIL_OPEN = 'false';
    const provider = new HttpModerationProvider();

    await expect(provider.checkText('随便一段话')).rejects.toThrow(
      '内容审核服务暂时不可用',
    );
  });

  it('未配置 URL 时跳过审核', async () => {
    delete process.env.CONTENT_MODERATION_URL;
    const provider = new HttpModerationProvider();

    await expect(
      provider.checkText('加微信也一样放行'),
    ).resolves.toBeUndefined();
  });
});
