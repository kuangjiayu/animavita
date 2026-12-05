import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTimestampsConfig, Types } from 'mongoose';
import { MongoPet } from './pet.schema';
import { MongoUser } from './user.schema';

@Schema({ timestamps: true, collection: 'pet_favorites' })
export class MongoPetFavorite {
  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  userId: Types.ObjectId;

  @Prop({ required: true, type: Types.ObjectId, ref: MongoPet.name })
  petId: Types.ObjectId;
}

export type PetFavoriteDocument = HydratedDocument<MongoPetFavorite> &
  SchemaTimestampsConfig;

export const PetFavoriteSchema =
  SchemaFactory.createForClass(MongoPetFavorite);
PetFavoriteSchema.index({ userId: 1, petId: 1 }, { unique: true });
