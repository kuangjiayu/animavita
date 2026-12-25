import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTimestampsConfig, Types } from 'mongoose';
import { MongoAdoptionRequest } from './adoption-request.schema';
import { MongoPet } from './pet.schema';
import { MongoUser } from './user.schema';

@Schema({ timestamps: true, collection: 'follow_ups' })
export class MongoFollowUp {
  @Prop({
    required: true,
    type: Types.ObjectId,
    ref: MongoAdoptionRequest.name,
  })
  requestId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoPet.name })
  petId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  adopterId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  ownerId: Types.ObjectId;

  /** 计划回访时间：领养日 + 7 / 30 / 90 天 */
  @Prop({ required: true })
  dueAt: Date;

  @Prop({ required: true, enum: ['pending', 'done'], default: 'pending' })
  status: 'pending' | 'done';

  @Prop({ default: '' })
  note: string;

  @Prop({ type: [String], default: [] })
  photos: string[];

  @Prop({ type: Date, default: null })
  completedAt: Date | null;
}

export type FollowUpDocument = HydratedDocument<MongoFollowUp> &
  SchemaTimestampsConfig;

export const FollowUpSchema = SchemaFactory.createForClass(MongoFollowUp);
FollowUpSchema.index({ adopterId: 1, dueAt: 1 });
FollowUpSchema.index({ petId: 1, dueAt: 1 });
