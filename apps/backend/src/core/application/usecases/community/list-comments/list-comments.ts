import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../../domain/errors';
import PostRepository, {
  POST_REPOSITORY,
} from '../../../repositories/post.repository';
import { COMMENT_DAO, CommentDao } from '../../../dao/comment.dao';
import { CommentDto } from '../../../dto/comment.dto';

@Injectable()
export default class ListComments {
  constructor(
    @Inject(COMMENT_DAO) private readonly commentDao: CommentDao,
    @Inject(POST_REPOSITORY)
    private readonly postRepository: PostRepository,
  ) {}

  async execute(postId: string): Promise<CommentDto[]> {
    const post = await this.postRepository.getById(postId);

    if (!post) {
      throw new NotFoundError('Post not found');
    }

    return this.commentDao.listByPost(postId);
  }
}
