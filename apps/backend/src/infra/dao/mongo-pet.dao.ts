import { PetDao } from '../../core/application/dao/pet.dao';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { Injectable } from '@nestjs/common';
import {
  MongoPet,
  PetDocument,
  PetDocumentWithUser,
} from '../mongo/schemas/pet.schema';
import { PetLike } from '../../core/application/dto/pet.dto';
import { toPetDto } from '../../core/application/dto/to-pet-dto';

export const RADIUS_OF_EARTH = 63781; // km

/** 附近列表最多返回多少条，避免地理位置查询在数据量大时返回全量 */
const MAX_NEAR_PETS = 50;

@Injectable()
export class MongoPetDAO implements PetDao {
  constructor(
    @InjectModel(MongoPet.name)
    private readonly petModel: Model<PetDocument>,
  ) {}

  async findNearest({ coordinates, adopterId, radius, excludePetIds = [] }) {
    const finalRadius = radius * 10; // 1.2 = 12km

    // Mongo 的地理查询要 [经度, 纬度] 数组（GeoJSON 顺序），而领域里是 { latitude, longitude }
    const point: [number, number] = [coordinates.longitude, coordinates.latitude];

    const query = this.petModel
      .find({
        status: 'available',
        location: {
          $geoWithin: {
            $centerSphere: [point, finalRadius / RADIUS_OF_EARTH],
          },
        },
      })
      .where('user')
      .ne(adopterId)
      .limit(MAX_NEAR_PETS);

    if (excludePetIds.length > 0) {
      query.where('_id').nin(excludePetIds);
    }

    const documents = await query.populate<PetDocumentWithUser>(
      'user',
      'id name',
    );

    return documents.map((document) => ({
      // 共用同一份映射，加字段只改 toPetDto
      ...toPetDto({
        id: document._id.toString(),
        ownerId: document.user._id.toString(),
        name: document.name,
        maturity: document.maturity,
        breed: document.breed,
        gender: document.gender,
        observations: document.observations,
        photos: document.photos,
        size: document.size,
        type: document.type,
        status: document.status,
      }),
      location: {
        longitude: document.location.coordinates[0],
        latitude: document.location.coordinates[1],
      },
      user: {
        id: document.user._id.toString(),
        name: document.user.name,
      },
      createdAt: document.createdAt.toString(),
      updatedAt: document.updatedAt.toString(),
    }));
  }

  async getByOwner(ownerId): Promise<PetLike[]> {
    const documents = await this.petModel.find({ user: new Types.ObjectId(ownerId) });

    return documents.map((document) => ({
      id: document._id.toString(),
      name: document.name,
      maturity: document.maturity,
      breed: document.breed,
      gender: document.gender,
      observations: document.observations,
      photos: document.photos,
      size: document.size,
      type: document.type,
      status: document.status,
    }));
  }
}
