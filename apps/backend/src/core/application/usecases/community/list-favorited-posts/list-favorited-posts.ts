import { Inject, Injectable } from '@nestjs/common';
import PostInteractionRepository, {
  POST_INTERACTION_REPOSITORY,
} from '../../../repositories/post-interaction.repository';
import { POST_DAO, PostDao } from '../../../dao/post.dao';
import { PostDto } from '../../../dto/post.dto';

/** 我收藏过的帖子 */
@Injectable()
export default class ListFavoritedPosts {
  constructor(
    @Inject(POST_INTERACTION_REPOSITORY)
    private readonly interactionRepository: PostInteractionRepository,
    @Inject(POST_DAO) private readonly postDao: PostDao,
  ) {}

  async execute(userId: string): Promise<PostDto[]> {
    const postIds = await this.interactionRepository.listFavoritedPostIds(
      userId,
    );

    if (postIds.length === 0) return [];

    return this.postDao.getByIds(postIds);
  }
}
