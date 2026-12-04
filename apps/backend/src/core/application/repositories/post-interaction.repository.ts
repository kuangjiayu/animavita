export const POST_INTERACTION_REPOSITORY = 'POST_INTERACTION_REPOSITORY';

/** 帖子与用户之间的互动记录：点赞、收藏各一条唯一索引 */
export default interface PostInteractionRepository {
  /** 返回 true 表示这次真的插入了（之前没点过） */
  addLike(postId: string, userId: string): Promise<boolean>;
  removeLike(postId: string, userId: string): Promise<boolean>;
  addFavorite(postId: string, userId: string): Promise<boolean>;
  removeFavorite(postId: string, userId: string): Promise<boolean>;
  /** 删帖时级联清理点赞与收藏 */
  removeByPost(postId: string): Promise<void>;
  hasLiked(postId: string, userId: string): Promise<boolean>;
  hasFavorited(postId: string, userId: string): Promise<boolean>;
}
