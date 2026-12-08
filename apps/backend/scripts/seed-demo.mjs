/**
 * 通过线上接口给空库灌一份演示数据（不依赖 ts-node，容器里也能跑）。
 * 用法：node scripts/seed-demo.mjs http://localhost:8080/api/v1
 */
const BASE = process.argv[2] ?? 'http://localhost:8080';

async function post(path, body, token) {
  const res = await fetch(`${BASE}/api/v1${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body ?? {}),
  });

  return { status: res.status, body: await res.json().catch(() => null) };
}

async function signUp(name, email) {
  const created = await post('/auth/signUp', {
    name,
    email,
    password: 'Password123',
  });

  if (created.status !== 201 && created.status !== 409) {
    console.log('signUp 失败', email, created.status, JSON.stringify(created.body));
    return null;
  }

  const signed = await post('/auth/signIn', { email, password: 'Password123' });
  return signed.body?.accessToken ?? null;
}

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

async function uploadPhoto(token) {
  const form = new FormData();
  form.append('file', new Blob([PNG], { type: 'image/png' }), 'pet.png');

  const res = await fetch(`${BASE}/api/v1/uploads/image`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: form,
  });

  const body = await res.json().catch(() => null);
  return body?.url ?? '';
}

async function main() {
  console.log('目标:', BASE);

  const ownerToken = await signUp('张主人', 'owner@email.com');
  const adopterToken = await signUp('李领养', 'adopter@email.com');

  if (!ownerToken || !adopterToken) {
    console.log('账号可能已存在，尝试直接登录');
  }

  const owner = ownerToken ?? (await post('/auth/signIn', { email: 'owner@email.com', password: 'Password123' })).body?.accessToken;
  const adopter = adopterToken ?? (await post('/auth/signIn', { email: 'adopter@email.com', password: 'Password123' })).body?.accessToken;

  const location = { latitude: 40.7829, longitude: -73.9654 };

  console.log('设置角色…');
  console.log('  owner:', (await post('/auth/completeSignUp', { role: 'owner', location }, owner)).status);
  console.log('  adopter:', (await post('/auth/completeSignUp', { role: 'adopter', location }, adopter)).status);

  console.log('上传图片…');
  const photo = await uploadPhoto(owner);
  console.log('  ', photo);

  if (!photo) {
    console.log('图片上传失败，后续无法发布宠物（发布要求必带图）');
    return;
  }

  const pets = [
    { name: 'Luna', breed: '边境牧羊犬', type: 'dog', gender: 'female', maturity: 'young', size: 'medium', observations: '精力旺盛，每天需要去公园奔跑' },
    { name: 'Milo', breed: '狸花猫', type: 'cat', gender: 'male', maturity: 'adult', size: 'small', observations: '安静温顺，最喜欢趴在窗台晒太阳' },
    { name: 'Thor', breed: '比格犬', type: 'dog', gender: 'male', maturity: 'puppy', size: 'small', observations: '好奇心很强，喜欢跟着人到处走' },
  ];

  for (const pet of pets) {
    const res = await post('/pets', { ...pet, photos: [photo] }, owner);
    console.log(`发布 ${pet.name}:`, res.status, res.body?.id ?? JSON.stringify(res.body));
  }

  const near = await fetch(`${BASE}/api/v1/pets/nearMe?radius=500`, {
    headers: { Authorization: `Bearer ${adopter}` },
  }).then(async (r) => ({ status: r.status, body: await r.json().catch(() => null) }));

  console.log('领养人可见宠物:', near.status, (near.body ?? []).map((p) => p.name).join(', '));
}

main().catch((e) => {
  console.error('failed:', e.message);
  process.exit(1);
});
