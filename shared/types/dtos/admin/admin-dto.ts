export type AdminPetRow = {
  id: string;
  name: string;
  breed: string;
  type: string;
  size: string;
  maturity: string;
  status: string;
  photo: string;
  photos: string[];
  ownerId: string;
  ownerName: string;
  createdAt: string;
};

export type AdminPostRow = {
  id: string;
  content: string;
  image: string;
  authorId: string;
  authorName: string;
  likeCount: number;
  commentCount: number;
  createdAt: string;
};
