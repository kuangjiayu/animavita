#!/usr/bin/env node
/*
 * 真实密钥冒烟测试（不经过 Nest，直接调 provider）
 *
 * 用法（在 apps/backend 下）：
 *   node --env-file=.env scripts/test-moderation.cjs "待审核文本"
 *   node --env-file=.env scripts/test-moderation.cjs "待审核文本" https://cdn.example.com/a.png
 *
 * 需要先 pnpm --filter backend build（读取 dist/）。
 */
/**
 * 本地编译产物在 dist/src/...；生产镜像把 dist 的内容直接铺到 /app，
 * 所以是 src/...。两个路径都试一下。
 */
function loadProvider() {
  const candidates = [
    '../dist/src/infra/services/tencent-moderation.provider',
    '../src/infra/services/tencent-moderation.provider',
  ];

  for (const candidate of candidates) {
    try {
      return require(candidate);
    } catch (error) {
      if (error.code !== 'MODULE_NOT_FOUND') throw error;
    }
  }

  console.error('找不到编译产物，请先执行 pnpm --filter backend build');
  process.exit(1);
}

const {
  createTencentProvider,
  tencentConfigured,
} = loadProvider();

async function main() {
  if (!tencentConfigured()) {
    console.error(
      '缺少 TENCENT_SECRET_ID / TENCENT_SECRET_KEY，请先写到 apps/backend/.env',
    );
    process.exit(1);
  }

  const [text, imageUrl] = process.argv.slice(2);
  const provider = createTencentProvider();

  try {
    await provider.checkText(text || '这是一条正常的内容');
    console.log('文本审核：通过');
  } catch (error) {
    console.log('文本审核：拒绝 -', error.message);
  }

  if (imageUrl) {
    try {
      await provider.checkImages([imageUrl]);
      console.log('图片审核：通过');
    } catch (error) {
      console.log('图片审核：拒绝 -', error.message);
    }
  }
}

main().catch((error) => {
  console.error('调用失败：', error.message);
  process.exit(1);
});
