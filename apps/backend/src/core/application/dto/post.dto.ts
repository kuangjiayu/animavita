export type PostDto = {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  images: string[];
  likeCount: number;
  favoriteCount: number;
  commentCount: number;
  createdAt: string;
};

export type PostFeed = {
  items: PostDto[];
  nextCursor: string | null;
};

export type PostInteractions = {
  liked: boolean;
  favorited: boolean;
  likeCount: number;
  favoriteCount: number;
  commentCount: number;
};
