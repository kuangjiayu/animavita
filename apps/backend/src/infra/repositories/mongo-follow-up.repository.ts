import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import FollowUp from '../../core/domain/follow-up/follow-up';
import FollowUpRepository from '../../core/application/repositories/follow-up.repository';
import {
  FollowUpDocument,
  MongoFollowUp,
} from '../mongo/schemas/follow-up.schema';

@Injectable()
export default class MongoFollowUpRepository implements FollowUpRepository {
  constructor(
    @InjectModel(MongoFollowUp.name)
    private readonly followUpModel: Model<FollowUpDocument>,
  ) {}

  private toEntity(document: FollowUpDocument): FollowUp {
    return FollowUp.create({
      id: document.id,
      requestId: document.requestId.toString(),
      petId: document.petId.toString(),
      adopterId: document.adopterId.toString(),
      ownerId: document.ownerId.toString(),
      dueAt: new Date(document.dueAt as unknown as string),
      status: document.status,
      note: document.note,
      photos: document.photos ?? [],
      completedAt: document.completedAt
        ? new Date(document.completedAt as unknown as string)
        : null,
    });
  }

  async getById(id: string): Promise<FollowUp | null> {
    if (!isValidObjectId(id)) return null;

    const document = await this.followUpModel.findById(id);

    return document ? this.toEntity(document) : null;
  }

  async store(followUp: FollowUp): Promise<{ id: string }> {
    if (!followUp.id || !isValidObjectId(followUp.id)) {
      const created = await this.followUpModel.create({
        requestId: new Types.ObjectId(followUp.requestId),
        petId: new Types.ObjectId(followUp.petId),
        adopterId: new Types.ObjectId(followUp.adopterId),
        ownerId: new Types.ObjectId(followUp.ownerId),
        dueAt: followUp.dueAt,
        status: followUp.status,
        note: followUp.note,
        photos: followUp.photos,
        completedAt: followUp.completedAt,
      });

      return { id: created.id };
    }

    await this.followUpModel.findByIdAndUpdate(followUp.id, {
      status: followUp.status,
      note: followUp.note,
      photos: followUp.photos,
      completedAt: followUp.completedAt,
    });

    return { id: followUp.id };
  }

  async storeMany(followUps: FollowUp[]): Promise<void> {
    if (followUps.length === 0) return;

    await this.followUpModel.insertMany(
      followUps.map((followUp) => ({
        requestId: new Types.ObjectId(followUp.requestId),
        petId: new Types.ObjectId(followUp.petId),
        adopterId: new Types.ObjectId(followUp.adopterId),
        ownerId: new Types.ObjectId(followUp.ownerId),
        dueAt: followUp.dueAt,
        status: followUp.status,
        note: followUp.note,
        photos: followUp.photos,
      })),
    );
  }

  async listByAdopter(adopterId: string): Promise<FollowUp[]> {
    if (!isValidObjectId(adopterId)) return [];

    const documents = await this.followUpModel
      .find({ adopterId: new Types.ObjectId(adopterId) })
      .sort({ dueAt: 1 });

    return documents.map((document) => this.toEntity(document));
  }

  async listByPet(petId: string): Promise<FollowUp[]> {
    if (!isValidObjectId(petId)) return [];

    const documents = await this.followUpModel
      .find({ petId: new Types.ObjectId(petId) })
      .sort({ dueAt: 1 });

    return documents.map((document) => this.toEntity(document));
  }
}
