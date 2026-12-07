import { PostDto, PostFeed } from '../dto/post.dto';

export const POST_DAO = 'POST_DAO';

export type ListPostsInput = {
  cursor?: string;
  limit?: number;
};

export interface PostDao {
  list(input: ListPostsInput): Promise<PostFeed>;
  getById(id: string): Promise<PostDto | null>;
  /** 按 id 批量取（我的点赞 / 我的收藏），返回顺序与入参一致 */
  getByIds(ids: string[]): Promise<PostDto[]>;
}
