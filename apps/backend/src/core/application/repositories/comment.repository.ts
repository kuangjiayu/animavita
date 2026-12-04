import Comment from '../../domain/comment/comment';

export const COMMENT_REPOSITORY = 'COMMENT_REPOSITORY';

export default interface CommentRepository {
  getById(id: string): Promise<Comment | null>;
  store(comment: Comment): Promise<{ id: string }>;
  remove(id: string): Promise<void>;
  /** 删帖时级联清理，避免孤儿评论 */
  removeByPost(postId: string): Promise<void>;
}
