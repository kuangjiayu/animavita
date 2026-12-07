import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { MongoPost, PostSchema } from '../infra/mongo/schemas/post.schema';
import {
  MongoPostFavorite,
  MongoPostLike,
  PostFavoriteSchema,
  PostLikeSchema,
} from '../infra/mongo/schemas/post-interaction.schema';
import {
  CommentSchema,
  MongoComment,
} from '../infra/mongo/schemas/comment.schema';
import {
  MongoNotification,
  NotificationSchema,
} from '../infra/mongo/schemas/notification.schema';
import MongoPostRepository from '../infra/repositories/mongo-post.repository';
import MongoPostDao from '../infra/dao/mongo-post.dao';
import MongoPostInteractionRepository from '../infra/repositories/mongo-post-interaction.repository';
import MongoCommentRepository from '../infra/repositories/mongo-comment.repository';
import MongoCommentDao from '../infra/dao/mongo-comment.dao';
import MongoNotificationRepository from '../infra/repositories/mongo-notification.repository';
import MongoNotificationDao from '../infra/dao/mongo-notification.dao';
import { PostsController } from '../infra/controllers/posts.controller';
import { NotificationsController } from '../infra/controllers/notifications.controller';
import { POST_REPOSITORY } from '../core/application/repositories/post.repository';
import { POST_DAO } from '../core/application/dao/post.dao';
import { POST_INTERACTION_REPOSITORY } from '../core/application/repositories/post-interaction.repository';
import { COMMENT_REPOSITORY } from '../core/application/repositories/comment.repository';
import { COMMENT_DAO } from '../core/application/dao/comment.dao';
import { NOTIFICATION_REPOSITORY } from '../core/application/repositories/notification.repository';
import { NOTIFICATION_DAO } from '../core/application/dao/notification.dao';
import { UserModule } from './user.module';
import CreatePost from '../core/application/usecases/community/create-post/create-post';
import ListPosts from '../core/application/usecases/community/list-posts/list-posts';
import GetPost from '../core/application/usecases/community/get-post/get-post';
import DeletePost from '../core/application/usecases/community/delete-post/delete-post';
import SetPostLike from '../core/application/usecases/community/set-post-like/set-post-like';
import SetPostFavorite from '../core/application/usecases/community/set-post-favorite/set-post-favorite';
import GetPostInteractions from '../core/application/usecases/community/get-post-interactions/get-post-interactions';
import ListLikedPosts from '../core/application/usecases/community/list-liked-posts/list-liked-posts';
import ListFavoritedPosts from '../core/application/usecases/community/list-favorited-posts/list-favorited-posts';
import CreateComment from '../core/application/usecases/community/create-comment/create-comment';
import ListComments from '../core/application/usecases/community/list-comments/list-comments';
import DeleteComment from '../core/application/usecases/community/delete-comment/delete-comment';
import ListNotifications from '../core/application/usecases/community/list-notifications/list-notifications';
import GetUnreadNotificationCount from '../core/application/usecases/community/get-unread-notification-count/get-unread-notification-count';
import MarkNotificationsRead from '../core/application/usecases/community/mark-notifications-read/mark-notifications-read';
import NotificationService from '../core/application/services/notification.service';

@Module({
  imports: [
    UserModule,
    MongooseModule.forFeature([
      { name: MongoPost.name, schema: PostSchema },
      { name: MongoPostLike.name, schema: PostLikeSchema },
      { name: MongoPostFavorite.name, schema: PostFavoriteSchema },
      { name: MongoComment.name, schema: CommentSchema },
      { name: MongoNotification.name, schema: NotificationSchema },
    ]),
  ],
  controllers: [PostsController, NotificationsController],
  providers: [
    NotificationService,
    CreatePost,
    ListPosts,
    GetPost,
    DeletePost,
    SetPostLike,
    SetPostFavorite,
    GetPostInteractions,
    ListLikedPosts,
    ListFavoritedPosts,
    CreateComment,
    ListComments,
    DeleteComment,
    ListNotifications,
    GetUnreadNotificationCount,
    MarkNotificationsRead,
    { provide: POST_REPOSITORY, useClass: MongoPostRepository },
    { provide: POST_DAO, useClass: MongoPostDao },
    {
      provide: POST_INTERACTION_REPOSITORY,
      useClass: MongoPostInteractionRepository,
    },
    { provide: COMMENT_REPOSITORY, useClass: MongoCommentRepository },
    { provide: COMMENT_DAO, useClass: MongoCommentDao },
    { provide: NOTIFICATION_REPOSITORY, useClass: MongoNotificationRepository },
    { provide: NOTIFICATION_DAO, useClass: MongoNotificationDao },
  ],
})
export class CommunityModule {}
