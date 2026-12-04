import { PostDto, PostFeed } from '../dto/post.dto';

export const POST_DAO = 'POST_DAO';

export type ListPostsInput = {
  cursor?: string;
  limit?: number;
};

export interface PostDao {
  list(input: ListPostsInput): Promise<PostFeed>;
  getById(id: string): Promise<PostDto | null>;
}
