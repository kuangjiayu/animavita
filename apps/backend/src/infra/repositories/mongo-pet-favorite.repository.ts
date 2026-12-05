import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import PetFavoriteRepository from '../../core/application/repositories/pet-favorite.repository';
import {
  MongoPetFavorite,
  PetFavoriteDocument,
} from '../mongo/schemas/pet-favorite.schema';

@Injectable()
export default class MongoPetFavoriteRepository
  implements PetFavoriteRepository
{
  constructor(
    @InjectModel(MongoPetFavorite.name)
    private readonly favoriteModel: Model<PetFavoriteDocument>,
  ) {}

  private ids(userId: string, petId: string) {
    return {
      userId: new Types.ObjectId(userId),
      petId: new Types.ObjectId(petId),
    };
  }

  async add(userId: string, petId: string): Promise<boolean> {
    if (!isValidObjectId(userId) || !isValidObjectId(petId)) return false;

    try {
      await this.favoriteModel.create(this.ids(userId, petId));
      return true;
    } catch (error) {
      // 撞唯一索引说明已经收藏过，视为幂等成功
      if ((error as { code?: number }).code === 11000) return false;

      throw error;
    }
  }

  async remove(userId: string, petId: string): Promise<boolean> {
    if (!isValidObjectId(userId) || !isValidObjectId(petId)) return false;

    const result = await this.favoriteModel.deleteOne(this.ids(userId, petId));

    return result.deletedCount === 1;
  }

  async exists(userId: string, petId: string): Promise<boolean> {
    if (!isValidObjectId(userId) || !isValidObjectId(petId)) return false;

    const found = await this.favoriteModel.exists(this.ids(userId, petId));

    return Boolean(found);
  }

  async listPetIds(userId: string): Promise<string[]> {
    if (!isValidObjectId(userId)) return [];

    const documents = await this.favoriteModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ createdAt: -1 })
      .select('petId')
      .lean();

    return documents.map((document) => document.petId.toString());
  }
}
