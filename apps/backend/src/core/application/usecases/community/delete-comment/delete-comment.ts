import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnauthorizedError } from '../../../../domain/errors';
import CommentRepository, {
  COMMENT_REPOSITORY,
} from '../../../repositories/comment.repository';
import PostRepository, {
  POST_REPOSITORY,
} from '../../../repositories/post.repository';
import UserRepository, {
  USER_REPOSITORY,
} from '../../../repositories/user.repository';

@Injectable()
export default class DeleteComment {
  constructor(
    @Inject(COMMENT_REPOSITORY)
    private readonly commentRepository: CommentRepository,
    @Inject(POST_REPOSITORY)
    private readonly postRepository: PostRepository,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepository,
  ) {}

  async execute(commentId: string, userId: string) {
    const comment = await this.commentRepository.getById(commentId);

    if (!comment) {
      throw new NotFoundError('Comment not found');
    }

    // 评论作者可以删自己的；帖子作者可以删自己帖子下的评论（版主语义）；
    // 管理员可以删除任何违规评论（包括审核接口漏掉的）
    const post = await this.postRepository.getById(comment.postId);
    const user = await this.userRepository.getById(userId);
    const isCommentAuthor = comment.authorId === userId;
    const isPostAuthor = post?.authorId === userId;
    const isAdmin = Boolean(user?.role?.isAdmin);

    if (!isCommentAuthor && !isPostAuthor && !isAdmin) {
      throw new UnauthorizedError(
        "You're not authorized to delete this comment",
      );
    }

    await this.commentRepository.remove(comment.id);
    await this.postRepository.incrementStats(comment.postId, { comments: -1 });
  }
}
