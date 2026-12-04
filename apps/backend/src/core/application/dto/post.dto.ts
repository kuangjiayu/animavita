export type PostDto = {
  id: string;
  authorId: string;
  authorName: string;
  content: string;
  images: string[];
  createdAt: string;
};

export type PostFeed = {
  items: PostDto[];
  nextCursor: string | null;
};

export type PostLike = Omit<PostDto, 'authorName'>;
