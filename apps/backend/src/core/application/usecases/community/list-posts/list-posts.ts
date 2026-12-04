import { Inject, Injectable } from '@nestjs/common';
import { POST_DAO, PostDao } from '../../../dao/post.dao';
import { PostFeed } from '../../../dto/post.dto';

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 30;

@Injectable()
export default class ListPosts {
  constructor(@Inject(POST_DAO) private readonly postDao: PostDao) {}

  async execute(input: { cursor?: string; limit?: number }): Promise<PostFeed> {
    const limit = Math.min(
      Math.max(Number(input.limit) || DEFAULT_LIMIT, 1),
      MAX_LIMIT,
    );

    return this.postDao.list({ cursor: input.cursor, limit });
  }
}
