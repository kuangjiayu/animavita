import type { CommunityTab } from '../types/post.types'

export const postKeys = {
  all: ['posts'] as const,
  lists: () => [...postKeys.all, 'list'] as const,
  feed: (tab: CommunityTab) => [...postKeys.lists(), tab] as const,
  detail: (id: string) => [...postKeys.all, 'detail', id] as const,
  interactions: (id: string) => [...postKeys.all, 'interactions', id] as const,
  comments: (id: string) => [...postKeys.all, 'comments', id] as const,
}
