/**
 * 早期 pets.user 既有字符串也有 ObjectId，导致按主人查询只命中一半数据。
 * 这里统一成 ObjectId。
 * 用法：node scripts/normalize-pet-owner.cjs
 */
const mongoose = require('mongoose');

const uri =
  process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/animavita';

(async () => {
  await mongoose.connect(uri);
  const pets = mongoose.connection.db.collection('pets');

  const documents = await pets.find({}).toArray();
  let fixed = 0;

  for (const document of documents) {
    if (typeof document.user === 'string') {
      await pets.updateOne(
        { _id: document._id },
        { $set: { user: new mongoose.Types.ObjectId(document.user) } },
      );
      fixed += 1;
    }
  }

  console.log('normalized pet owners:', fixed);

  const types = await pets
    .aggregate([{ $group: { _id: { $type: '$user' }, n: { $sum: 1 } } }])
    .toArray();
  console.log('user id types:', JSON.stringify(types));

  await mongoose.disconnect();
})();
