import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { UserModule } from './user.module';
import { AdminController } from '../infra/controllers/admin.controller';
import ListModerationTargets from '../core/application/usecases/moderation/list-moderation-targets/list-moderation-targets';
import MongoAdminModerationDao from '../infra/dao/admin-moderation.dao';
import { ADMIN_MODERATION_DAO } from '../core/application/dao/admin-moderation.dao';
import { MongoPet, PetSchema } from '../infra/mongo/schemas/pet.schema';
import { MongoPost, PostSchema } from '../infra/mongo/schemas/post.schema';
import { MongoUser, UserSchema } from '../infra/mongo/schemas/user.schema';

/** 管理端审核列表：宠物与社区内容 */
@Module({
  imports: [
    UserModule,
    MongooseModule.forFeature([
      { name: MongoPet.name, schema: PetSchema },
      { name: MongoPost.name, schema: PostSchema },
      { name: MongoUser.name, schema: UserSchema },
    ]),
  ],
  controllers: [AdminController],
  providers: [
    ListModerationTargets,
    { provide: ADMIN_MODERATION_DAO, useClass: MongoAdminModerationDao },
  ],
})
export class AdminModule {}
