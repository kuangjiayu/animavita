import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  FollowUpSchema,
  MongoFollowUp,
} from '../infra/mongo/schemas/follow-up.schema';
import { MongoPet, PetSchema } from '../infra/mongo/schemas/pet.schema';
import MongoFollowUpRepository from '../infra/repositories/mongo-follow-up.repository';
import { MongoPetRepository } from '../infra/repositories/mongo-pet.repository';
import { FollowUpsController } from '../infra/controllers/follow-ups.controller';
import { FOLLOW_UP_REPOSITORY } from '../core/application/repositories/follow-up.repository';
import { PET_REPOSITORY } from '../core/application/repositories/pet.repository';
import CreateFollowUps from '../core/application/usecases/common/create-follow-ups/create-follow-ups';
import ListMyFollowUps from '../core/application/usecases/adopter/list-my-follow-ups/list-my-follow-ups';
import SubmitFollowUp from '../core/application/usecases/adopter/submit-follow-up/submit-follow-up';
import ListPetFollowUps from '../core/application/usecases/common/list-pet-follow-ups/list-pet-follow-ups';

/**
 * 回访模块。CreateFollowUps / ListPetFollowUps 也被别的模块用到，
 * 所以在这里导出，避免每个模块都重复绑定一份仓储。
 */
@Module({
  imports: [
    MongooseModule.forFeature([
      { name: MongoFollowUp.name, schema: FollowUpSchema },
      { name: MongoPet.name, schema: PetSchema },
    ]),
  ],
  controllers: [FollowUpsController],
  providers: [
    CreateFollowUps,
    ListMyFollowUps,
    SubmitFollowUp,
    ListPetFollowUps,
    { provide: FOLLOW_UP_REPOSITORY, useClass: MongoFollowUpRepository },
    { provide: PET_REPOSITORY, useClass: MongoPetRepository },
  ],
  exports: [CreateFollowUps, ListPetFollowUps, FOLLOW_UP_REPOSITORY],
})
export class FollowUpModule {}
