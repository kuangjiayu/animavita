import { CommentDto } from '../dto/comment.dto';

export const COMMENT_DAO = 'COMMENT_DAO';

export interface CommentDao {
  listByPost(postId: string): Promise<CommentDto[]>;
}
