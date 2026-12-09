import { Inject, Injectable } from '@nestjs/common';
import Comment from '../../../../domain/comment/comment';
import { EntityError, NotFoundError } from '../../../../domain/errors';
import {
  CONTENT_MODERATION,
  ContentModerationProvider,
} from '../../../services/content-moderation.service';
import CommentRepository, {
  COMMENT_REPOSITORY,
} from '../../../repositories/comment.repository';
import PostRepository, {
  POST_REPOSITORY,
} from '../../../repositories/post.repository';
import NotificationService from '../../../services/notification.service';

type Input = {
  postId: string;
  content: string;
  parentId?: string;
};

@Injectable()
export default class CreateComment {
  constructor(
    @Inject(COMMENT_REPOSITORY)
    private readonly commentRepository: CommentRepository,
    @Inject(POST_REPOSITORY)
    private readonly postRepository: PostRepository,
    private readonly notificationService: NotificationService,
    @Inject(CONTENT_MODERATION)
    private readonly moderation: ContentModerationProvider,
  ) {}

  async execute({ postId, content, parentId }: Input, authorId: string) {
    const post = await this.postRepository.getById(postId);

    if (!post) {
      throw new NotFoundError('Post not found');
    }

    await this.moderation.checkText(content);

    // 两个概念要分开：
    // - parentId（根评论）：决定这条回复挂在谁下面，保证只有两层
    // - replyToId（被回复的那条）：决定界面显示「回复 @谁」
    let rootId: string | undefined;
    let replyToId: string | undefined;
    let replyToAuthorId: string | undefined;

    if (parentId) {
      const target = await this.commentRepository.getById(parentId);

      if (!target) {
        throw new NotFoundError('Parent comment not found');
      }

      if (target.postId !== postId) {
        throw new EntityError('Parent comment belongs to another post');
      }

      rootId = target.parentId ?? target.id;
      replyToId = target.id;
      replyToAuthorId = target.authorId;
    }

    const comment = Comment.create({
      postId,
      authorId,
      content,
      parentId: rootId,
      replyToId,
    });
    const { id } = await this.commentRepository.store(comment);

    // 评论数也是冗余计数，和点赞一样用原子自增
    await this.postRepository.incrementStats(postId, { comments: 1 });

    // 回复通知被回复的人；直接评论通知帖子作者
    if (replyToAuthorId) {
      await this.notificationService.notify('comment_replied', {
        recipientId: replyToAuthorId,
        actorId: authorId,
        postId,
        commentId: id,
      });
    } else {
      await this.notificationService.notify('post_commented', {
        recipientId: post.authorId,
        actorId: authorId,
        postId,
        commentId: id,
      });
    }

    return { id };
  }
}
