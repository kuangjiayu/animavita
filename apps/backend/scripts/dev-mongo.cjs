const { MongoMemoryServer } = require('mongodb-memory-server');

(async () => {
  const mongod = await MongoMemoryServer.create({
    instance: { port: 27017, dbName: 'animavita' },
  });

  console.log(`MONGO_URI=${mongod.getUri()}`);
  setInterval(() => {},1 << 30);
  
  const stop = async () => {
    await mongod.stop();
    process.exit(0);
  };
  process.on('SIGINT',stop);
  process.on('SIGTERM',stop);
})();