/**
 * 给早期宠物数据补上 status 字段（新增字段后存量数据没有默认值）。
 * 用法：node scripts/migrate-pet-status.cjs
 */
const mongoose = require('mongoose');

const uri =
  process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/animavita';

(async () => {
  await mongoose.connect(uri);
  const pets = mongoose.connection.db.collection('pets');

  const res = await pets.updateMany(
    { status: { $exists: false } },
    { $set: { status: 'available' } },
  );
  console.log('migrated:', res.modifiedCount);

  const grouped = await pets
    .aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }])
    .toArray();
  console.log('by status:', JSON.stringify(grouped));

  await mongoose.disconnect();
})();
