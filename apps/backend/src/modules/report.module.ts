import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  MongoReport,
  ReportSchema,
} from '../infra/mongo/schemas/report.schema';
import { MongoPost, PostSchema } from '../infra/mongo/schemas/post.schema';
import {
  CommentSchema,
  MongoComment,
} from '../infra/mongo/schemas/comment.schema';
import MongoReportRepository from '../infra/repositories/mongo-report.repository';
import MongoPostRepository from '../infra/repositories/mongo-post.repository';
import MongoCommentRepository from '../infra/repositories/mongo-comment.repository';
import { ReportsController } from '../infra/controllers/reports.controller';
import { REPORT_REPOSITORY } from '../core/application/repositories/report.repository';
import { POST_REPOSITORY } from '../core/application/repositories/post.repository';
import { COMMENT_REPOSITORY } from '../core/application/repositories/comment.repository';
import { UserModule } from './user.module';
import CreateReport from '../core/application/usecases/moderation/create-report/create-report';
import MongoPostInteractionRepository from '../infra/repositories/mongo-post-interaction.repository';
import MongoNotificationRepository from '../infra/repositories/mongo-notification.repository';
import {
  MongoPostFavorite,
  MongoPostLike,
  PostFavoriteSchema,
  PostLikeSchema,
} from '../infra/mongo/schemas/post-interaction.schema';
import {
  MongoNotification,
  NotificationSchema,
} from '../infra/mongo/schemas/notification.schema';
import { POST_INTERACTION_REPOSITORY } from '../core/application/repositories/post-interaction.repository';
import { NOTIFICATION_REPOSITORY } from '../core/application/repositories/notification.repository';
import ListReports from '../core/application/usecases/moderation/list-reports/list-reports';
import HandleReport from '../core/application/usecases/moderation/handle-report/handle-report';

/**
 * 举报模块。校验举报目标是否存在需要读帖子/评论，
 * 因此在这里各自绑定一份仓储（模块作用域，下同）。
 */
@Module({
  imports: [
    UserModule,
    MongooseModule.forFeature([
      { name: MongoReport.name, schema: ReportSchema },
      { name: MongoPost.name, schema: PostSchema },
      { name: MongoComment.name, schema: CommentSchema },
      { name: MongoPostLike.name, schema: PostLikeSchema },
      { name: MongoPostFavorite.name, schema: PostFavoriteSchema },
      { name: MongoNotification.name, schema: NotificationSchema },
    ]),
  ],
  controllers: [ReportsController],
  providers: [
    CreateReport,
    ListReports,
    HandleReport,
    { provide: REPORT_REPOSITORY, useClass: MongoReportRepository },
    { provide: POST_REPOSITORY, useClass: MongoPostRepository },
    { provide: COMMENT_REPOSITORY, useClass: MongoCommentRepository },
    {
      provide: POST_INTERACTION_REPOSITORY,
      useClass: MongoPostInteractionRepository,
    },
    { provide: NOTIFICATION_REPOSITORY, useClass: MongoNotificationRepository },
  ],
})
export class ReportModule {}
