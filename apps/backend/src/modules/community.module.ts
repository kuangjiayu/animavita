import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MongoPost, PostSchema } from '../infra/mongo/schemas/post.schema';
import MongoPostRepository from '../infra/repositories/mongo-post.repository';
import MongoPostDao from '../infra/dao/mongo-post.dao';
import { PostsController } from '../infra/controllers/posts.controller';
import { POST_REPOSITORY } from '../core/application/repositories/post.repository';
import { POST_DAO } from '../core/application/dao/post.dao';
import { UserModule } from './user.module';
import CreatePost from '../core/application/usecases/community/create-post/create-post';
import ListPosts from '../core/application/usecases/community/list-posts/list-posts';
import GetPost from '../core/application/usecases/community/get-post/get-post';
import DeletePost from '../core/application/usecases/community/delete-post/delete-post';

@Module({
  imports: [
    UserModule,
    MongooseModule.forFeature([{ name: MongoPost.name, schema: PostSchema }]),
  ],
  controllers: [PostsController],
  providers: [
    CreatePost,
    ListPosts,
    GetPost,
    DeletePost,
    { provide: POST_REPOSITORY, useClass: MongoPostRepository },
    { provide: POST_DAO, useClass: MongoPostDao },
  ],
})
export class CommunityModule {}
