import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../../../domain/errors';
import { POST_DAO, PostDao } from '../../../dao/post.dao';
import { PostDto } from '../../../dto/post.dto';

@Injectable()
export default class GetPost {
  constructor(@Inject(POST_DAO) private readonly postDao: PostDao) {}

  async execute(postId: string): Promise<PostDto> {
    const post = await this.postDao.getById(postId);

    if (!post) {
      throw new NotFoundError('Post not found');
    }

    return post;
  }
}
