/**
 * 把某个账号提升为管理员（v2 没有注册管理员的入口，用脚本授予）。
 * 用法：node scripts/make-admin.cjs <email>
 */
const mongoose = require('mongoose');

const email = process.argv[2];
const uri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/animavita';

if (!email) {
  console.error('usage: node scripts/make-admin.cjs <email>');
  process.exit(1);
}

(async () => {
  await mongoose.connect(uri);
  const users = mongoose.connection.db.collection('users');

  const user = await users.findOne({ email });

  if (!user) {
    console.error('user not found:', email);
    process.exit(1);
  }

  await users.updateOne({ _id: user._id }, { $set: { role: 'admin' } });
  console.log(`${email} is now admin; sign in again to apply`);

  await mongoose.disconnect();
})();
