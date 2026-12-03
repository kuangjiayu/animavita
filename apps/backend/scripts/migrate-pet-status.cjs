const mongoose = require('D:/learn/ds_help_learn/animavita/node_modules/mongoose');

(async () => {
  await mongoose.connect('mongodb://127.0.0.1:27017/animavita');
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
