export type CommunityTab = 'all' | 'liked' | 'favorited'

export type Post = {
  id: string
  authorId: string
  authorName: string
  content: string
  images: string[]
  likeCount: number
  favoriteCount: number
  commentCount: number
  createdAt: string
}

export type PostFeed = {
  items: Post[]
  nextCursor: string | null
}

export type PostInteractions = {
  liked: boolean
  favorited: boolean
  likeCount: number
  favoriteCount: number
  commentCount: number
}

export type InteractionKind = 'like' | 'favorite'

export type CommentDto = {
  id: string
  postId: string
  authorId: string
  authorName: string
  content: string
  parentId: string | null
  parentAuthorName: string | null
  replyToId: string | null
  replyToAuthorName: string | null
  createdAt: string
}

export type CreatePostInput = {
  content: string
  images: string[]
}
