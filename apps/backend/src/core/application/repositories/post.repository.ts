import Post from '../../domain/post/post';

export const POST_REPOSITORY = 'POST_REPOSITORY';

export default interface PostRepository {
  getById(id: string): Promise<Post | null>;
  store(post: Post): Promise<{ id: string }>;
  remove(id: string): Promise<void>;
  /** 原子增减计数：，避免读-改-写丢更新 */
  incrementStats(
    id: string,
    delta: { likes?: number; favorites?: number; comments?: number },
  ): Promise<void>;
}
