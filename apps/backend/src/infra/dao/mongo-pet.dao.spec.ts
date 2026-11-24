import mongoose, { Types, Model } from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { PetDocument, PetSchema } from '../mongo/schemas/pet.schema';
import { MongoPetDAO } from './mongo-pet.dao';

jest.setTimeout(60000);

let mongo: MongoMemoryServer;
let model: Model<PetDocument>;
let dao: MongoPetDAO;

beforeAll(async () => {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  model = mongoose.model<PetDocument>('MogoPetDaoSpec', PetSchema);
  dao = new MongoPetDAO(model);
});

beforeEach(async () => {
  await model.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

it('按 owner id 字符串返回该 owner 的宠物', async () => {
  const userId = new Types.ObjectId();
  const otherUserId = new Types.ObjectId();

  await model.create({
    name: 'Dog',
    gender: 'female',
    breed: 'unkown',
    type: 'cat',
    maturity: 'young',
    size: 'big',
    user: userId,
  } as any);

  await model.create({
    name: 'Cat',
    gender: 'female',
    breed: 'unkown',
    type: 'cat',
    maturity: 'young',
    size: 'big',
    user: otherUserId,
  } as any);

  const result = await dao.getByOwner(userId.toString());
  expect(result).toHaveLength(1);
  expect(result[0].name).toBe('Dog');
});
