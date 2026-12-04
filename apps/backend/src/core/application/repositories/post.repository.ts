import Post from '../../domain/post/post';

export const POST_REPOSITORY = 'POST_REPOSITORY';

export default interface PostRepository {
  getById(id: string): Promise<Post | null>;
  store(post: Post): Promise<{ id: string }>;
  remove(id: string): Promise<void>;
}
