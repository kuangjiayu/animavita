import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { getConnectionToken } from '@nestjs/mongoose';
import { hash } from 'argon2';
import * as cookieParser from 'cookie-parser';
import { Connection, Types } from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { mkdir } from 'fs/promises';
import * as path from 'path';

const PORT = Number(process.env.WEB_E2E_BACKEND_PORT ?? 3101);
const PASSWORD = 'Password123';

/**
 * Dedicated backend for the browser E2E suite. It uses a disposable MongoDB
 * replica set, local image storage and fixed accounts/pets. No Docker or S3 is
 * required, and every run starts from the same data.
 */
async function bootstrap() {
  process.env.NODE_ENV = 'test';
  process.env.JWT_ACCESS_SECRET = 'web-e2e-access-secret';
  process.env.JWT_ACCESS_TOKEN_EXPIRATION = '15m';
  process.env.JWT_REFRESH_SECRET = 'web-e2e-refresh-secret';
  process.env.JWT_REFRESH_TOKEN_EXPIRATION = '7d';
  process.env.CONTENT_MODERATION_FAIL_OPEN = 'true';
  process.env.CONTENT_MODERATION_URL = '';
  process.env.TENCENT_SECRET_ID = '';
  process.env.TENCENT_SECRET_KEY = '';
  // ConfigModule loads the developer's .env later, but dotenv does not replace
  // keys that already exist. Empty strings keep StorageModule on local disk.
  process.env.AWS_S3_BUCKET_NAME = '';
  process.env.AWS_ENDPOINT = '';

  const uploadDir = path.resolve(__dirname, '../.tmp/web-e2e-uploads');
  await mkdir(uploadDir, { recursive: true });
  process.env.UPLOAD_DIR = uploadDir;

  const mongod = await MongoMemoryReplSet.create({
    replSet: { count: 1 },
  });
  process.env.MONGODB_URI = mongod.getUri();

  // AppModule reads MONGODB_URI through ConfigService during initialization,
  // so import it only after the in-memory URI exists.
  const { AppModule } = await import('../src/modules/app.module');
  const { ErrorMapperInterceptor } = await import(
    '../src/infra/interceptors/error-mapper.interceptor'
  );

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: false,
  });
  app.use(cookieParser());
  app.useGlobalInterceptors(new ErrorMapperInterceptor());
  app.enableCors({ origin: true, credentials: true });
  app.enableShutdownHooks();
  app.useStaticAssets(uploadDir, {
    prefix: '/uploads/',
    index: false,
    maxAge: '7d',
  });

  const connection = app.get<Connection>(getConnectionToken());
  await connection.dropDatabase();
  await seed(connection);

  await app.listen(PORT, '127.0.0.1');
  console.log(`WEB_E2E_BACKEND_READY http://127.0.0.1:${PORT}`);

}

async function seed(connection: Connection) {
  const now = new Date();
  const ownerId = new Types.ObjectId();
  const adopterId = new Types.ObjectId();
  const adminId = new Types.ObjectId();
  const password = await hash(PASSWORD);
  const ownerLocation = {
    type: 'Point',
    coordinates: [-73.9654, 40.7829],
  };
  const adopterLocation = {
    type: 'Point',
    coordinates: [-73.9862, 40.7061],
  };

  await connection.collection('users').insertMany([
    {
      _id: ownerId,
      name: 'John Owner',
      email: 'owner@email.com',
      password,
      phoneNumber: '+12125551234',
      role: 'owner',
      location: ownerLocation,
      photoUri: '',
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: adopterId,
      name: 'Jane Adopter',
      email: 'adopter@email.com',
      password,
      phoneNumber: '+12125555678',
      role: 'adopter',
      location: adopterLocation,
      photoUri: '',
      createdAt: now,
      updatedAt: now,
    },
    {
      _id: adminId,
      name: 'Ada Admin',
      email: 'admin@email.com',
      password,
      phoneNumber: '+12125550123',
      role: 'admin',
      location: ownerLocation,
      photoUri: '',
      createdAt: now,
      updatedAt: now,
    },
  ]);

  const petDocs = [
    pet('Max', 'Golden Retriever', 'dog', 'available', ownerId),
    pet('Luna', 'Siamese', 'cat', 'available', ownerId),
    pet('Mittens', 'Persian', 'cat', 'available', ownerId),
    pet('Rocky', 'German Shepherd', 'dog', 'available', ownerId),
    pet('Buddy', 'Beagle', 'dog', 'adopted', ownerId),
  ];
  await connection.collection('pets').insertMany(petDocs);

  const buddyRequestId = new Types.ObjectId();
  await connection.collection('adoption-requests').insertOne({
    _id: buddyRequestId,
    petId: petDocs[4]._id,
    adopterId,
    status: 'accepted',
    denialReason: null,
    questionnaire: {
      housing: 'own',
      hasExperience: true,
      dailyHours: 4,
      familyAgreed: true,
      note: 'E2E seeded adoption',
    },
    createdAt: new Date(now.getTime() - 8 * 86400000),
    updatedAt: new Date(now.getTime() - 8 * 86400000),
  });

  // The follow-up window is the local calendar day of dueAt. Using "now"
  // keeps it open while the Playwright worker is running.
  await connection.collection('follow_ups').insertOne({
    requestId: buddyRequestId,
    petId: petDocs[4]._id,
    adopterId,
    ownerId,
    dueAt: now,
    status: 'pending',
    note: '',
    photos: [],
    completedAt: null,
    createdAt: now,
    updatedAt: now,
  });

  function pet(
    name: string,
    breed: string,
    type: 'dog' | 'cat',
    status: 'available' | 'adopted',
    owner: Types.ObjectId,
  ) {
    return {
      _id: new Types.ObjectId(),
      name,
      breed,
      type,
      gender: name === 'Luna' || name === 'Mittens' ? 'female' : 'male',
      maturity: 'adult',
      size: 'medium',
      observations: 'Browser E2E fixture pet',
      photos: [],
      user: owner,
      status,
      location: ownerLocation,
      createdAt: now,
      updatedAt: now,
    };
  }
}

bootstrap().catch((error) => {
  console.error(error);
  process.exit(1);
});
