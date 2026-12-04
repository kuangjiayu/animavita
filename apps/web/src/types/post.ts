export type Post = {
  id: string
  authorId: string
  authorName: string
  content: string
  images: string[]
  createdAt: string
}

export type PostFeed = {
  items: Post[]
  nextCursor: string | null
}
