/**
 * 会话与消息里的 id 曾被存成字符串，而查询用 ObjectId 比较，
 * 表现为会话列表与消息列表恒为空。这里统一成 ObjectId。
 * 用法：node scripts/migrate-chat-ids.cjs
 */
const mongoose = require('mongoose');

const uri =
  process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/animavita';

(async () => {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;

  let conversationsFixed = 0;
  for (const document of await db.collection('conversations').find({}).toArray()) {
    const patch = {};

    for (const key of ['petId', 'adopterId', 'ownerId']) {
      if (typeof document[key] === 'string') {
        patch[key] = new mongoose.Types.ObjectId(document[key]);
      }
    }

    if (Object.keys(patch).length > 0) {
      await db.collection('conversations').updateOne({ _id: document._id }, { $set: patch });
      conversationsFixed += 1;
    }
  }

  let messagesFixed = 0;
  for (const document of await db.collection('messages').find({}).toArray()) {
    const patch = {};

    for (const key of ['conversationId', 'senderId']) {
      if (typeof document[key] === 'string') {
        patch[key] = new mongoose.Types.ObjectId(document[key]);
      }
    }

    if (Object.keys(patch).length > 0) {
      await db.collection('messages').updateOne({ _id: document._id }, { $set: patch });
      messagesFixed += 1;
    }
  }

  console.log(
    'conversations fixed:',
    conversationsFixed,
    '| messages fixed:',
    messagesFixed,
  );

  await mongoose.disconnect();
})();
