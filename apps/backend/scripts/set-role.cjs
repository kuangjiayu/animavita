/**
 * 设置账号角色（v2 没有角色管理界面，用脚本维护）。
 * 用法：node scripts/set-role.cjs <email> <owner|adopter|admin>
 */
const mongoose = require('mongoose');

const [email, role] = process.argv.slice(2);
const allowed = ['owner', 'adopter', 'admin'];
const uri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/animavita';

if (!email || !allowed.includes(role)) {
  console.error('usage: node scripts/set-role.cjs <email> <owner|adopter|admin>');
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

  await users.updateOne({ _id: user._id }, { $set: { role } });
  console.log(`${email} -> ${role} (sign in again to apply)`);

  await mongoose.disconnect();
})();
