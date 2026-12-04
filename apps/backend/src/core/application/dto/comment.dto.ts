export type CommentDto = {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  content: string;
  parentId: string | null;
  parentAuthorName: string | null;
  replyToId: string | null;
  replyToAuthorName: string | null;
  createdAt: string;
};
