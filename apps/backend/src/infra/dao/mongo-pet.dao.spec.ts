import mongoose, { Model, Types } from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { MongoPet, PetSchema } from '../mongo/schemas/pet.schema';
import { MongoPetDAO } from './mongo-pet.dao';

jest.setTimeout(60000);

let mongo: MongoMemoryServer;
let model: Model<MongoPet>;
let dao: MongoPetDAO;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  // 模型名必须唯一，不能复用 'MongoPet'，否则 OverwriteModelError
  model = mongoose.model<MongoPet>('MongoPetDAOSpec', PetSchema);
  dao = new MongoPetDAO(model as any);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

it('能插进一条 pet', async () => {
  const userId = new Types.ObjectId();

  // TODO(你写)：用 model.create 插入一条 pet
  // 要求：user 字段是 userId（ObjectId），pet.schema.ts 里 required 的字段一个都不能少
  await model.create({
    name: 'Dog',
    gender: 'female',
    breed: 'unkown',
    type: 'cat',
    maturity: 'young',
    size: 'big',
    user: userId,
  } as any);

  const result = await dao.getByOwner(userId.toString());
  expect(result).toHaveLength(1);
});
