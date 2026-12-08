/**
 * 给空库或已有库灌演示数据（只依赖接口，容器内外都能跑）。
 * 用法：node scripts/seed-demo.mjs http://localhost:8080
 *
 * 说明：演示图片用 picsum.photos 的随机图，比上传 1x1 像素图好看；
 * 上传接口本身另有验证（见日志里的 uploadPhoto 结果）。
 */
const BASE = process.argv[2] ?? 'http://localhost:8080';

const PETS = [
  {
    name: 'Luna',
    breed: '边境牧羊犬',
    type: 'dog',
    gender: 'female',
    maturity: 'young',
    size: 'medium',
    observations: '精力旺盛，每天需要去公园奔跑',
    photo: 'https://picsum.photos/seed/luna-dog/600/400',
  },
  {
    name: 'Milo',
    breed: '狸花猫',
    type: 'cat',
    gender: 'male',
    maturity: 'adult',
    size: 'small',
    observations: '安静温顺，最喜欢趴在窗台晒太阳',
    photo: 'https://picsum.photos/seed/milo-cat/600/400',
  },
  {
    name: 'Thor',
    breed: '比格犬',
    type: 'dog',
    gender: 'male',
    maturity: 'puppy',
    size: 'small',
    observations: '好奇心很强，喜欢跟着人到处走',
    photo: 'https://picsum.photos/seed/thor-dog/600/400',
  },
];

async function call(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(`${BASE}/api/v1${path}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  return { status: res.status, body: await res.json().catch(() => null) };
}

async function ensureAccount(name, email) {
  await call('/auth/signUp', {
    method: 'POST',
    body: { name, email, password: 'Password123' },
  });

  const signed = await call('/auth/signIn', {
    method: 'POST',
    body: { email, password: 'Password123' },
  });

  return signed.body?.accessToken ?? null;
}

/** 验证上传接口可用（图片会被写进 uploads 卷） */
async function checkUpload(token) {
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );

  const form = new FormData();
  form.append('file', new Blob([png], { type: 'image/png' }), 'health.png');

  const res = await fetch(`${BASE}/api/v1/uploads/image`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  const body = await res.json().catch(() => null);
  return { status: res.status, url: body?.url ?? '' };
}

async function main() {
  console.log('目标:', BASE);

  const owner = await ensureAccount('张主人', 'owner@email.com');
  const adopter = await ensureAccount('李领养', 'adopter@email.com');

  if (!owner || !adopter) {
    console.error('账号创建或登录失败，请检查服务是否正常');
    process.exit(1);
  }

  const location = { latitude: 40.7829, longitude: -73.9654 };

  console.log(
    '确保角色:',
    (await call('/auth/completeSignUp', { method: 'POST', body: { role: 'owner', location }, token: owner })).status,
    (await call('/auth/completeSignUp', { method: 'POST', body: { role: 'adopter', location }, token: adopter })).status,
  );

  const upload = await checkUpload(owner);
  console.log('上传接口自检:', upload.status, upload.url);

  const mine = await call('/pets/my', { token: owner });
  const existing = new Map((mine.body ?? []).map((pet) => [pet.name, pet]));

  for (const pet of PETS) {
    const payload = {
      name: pet.name,
      breed: pet.breed,
      type: pet.type,
      gender: pet.gender,
      maturity: pet.maturity,
      size: pet.size,
      observations: pet.observations,
      photos: [pet.photo],
    };

    const current = existing.get(pet.name);

    if (current) {
      // 已有同名宠物：只更新照片与描述，避免重复创建
      const res = await call('/pets', { method: 'PATCH', body: { id: current.id, ...payload }, token: owner });
      console.log(`更新 ${pet.name}:`, res.status);
      continue;
    }

    const created = await call('/pets', { method: 'POST', body: payload, token: owner });
    console.log(`创建 ${pet.name}:`, created.status, created.body?.id ?? '');
  }

  const near = await call('/pets/nearMe?radius=500', { token: adopter });
  console.log('领养人可见:', near.status, (near.body ?? []).map((pet) => pet.name).join(', '));
}

main().catch((error) => {
  console.error('failed:', error.message);
  process.exit(1);
});
