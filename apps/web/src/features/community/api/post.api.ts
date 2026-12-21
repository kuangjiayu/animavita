import { request } from '../../../api'
import type {
  CommentDto,
  CreatePostInput,
  InteractionKind,
  Post,
  PostFeed,
  PostInteractions,
} from '../types/post.types'

export function fetchPostFeed(
  cursor?: string,
  limit = 12,
): Promise<PostFeed> {
  const params = new URLSearchParams({ limit: String(limit) })
  if (cursor) params.set('cursor', cursor)
  return request<PostFeed>(`/posts?${params.toString()}`)
}

export function fetchLikedPosts(): Promise<Post[]> {
  return request<Post[]>('/posts/liked')
}

export function fetchFavoritedPosts(): Promise<Post[]> {
  return request<Post[]>('/posts/favorited')
}

export function fetchPostDetail(postId: string): Promise<Post> {
  return request<Post>(`/posts/${encodeURIComponent(postId)}`)
}

export function fetchPostInteractions(
  postId: string,
): Promise<PostInteractions> {
  return request<PostInteractions>(
    `/posts/${encodeURIComponent(postId)}/interactions`,
  )
}

export function setPostInteraction(
  postId: string,
  kind: InteractionKind,
  active: boolean,
): Promise<PostInteractions> {
  return request<PostInteractions>(
    `/posts/${encodeURIComponent(postId)}/${kind}`,
    { method: active ? 'PUT' : 'DELETE' },
  )
}

export function fetchPostComments(postId: string): Promise<CommentDto[]> {
  return request<CommentDto[]>(
    `/posts/${encodeURIComponent(postId)}/comments`,
  )
}

export function createPostComment(
  postId: string,
  content: string,
  parentId?: string,
): Promise<{ id: string }> {
  return request<{ id: string }>(
    `/posts/${encodeURIComponent(postId)}/comments`,
    {
      method: 'POST',
      body: JSON.stringify({ content, parentId }),
    },
  )
}

export function deletePostComment(
  postId: string,
  commentId: string,
): Promise<void> {
  return request<void>(
    `/posts/${encodeURIComponent(postId)}/comments/${encodeURIComponent(commentId)}`,
    { method: 'DELETE' },
  )
}

export function createPost(input: CreatePostInput): Promise<{ id: string }> {
  return request<{ id: string }>('/posts', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function deletePost(postId: string): Promise<void> {
  return request<void>(`/posts/${encodeURIComponent(postId)}`, {
    method: 'DELETE',
  })
}
