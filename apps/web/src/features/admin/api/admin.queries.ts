export const adminKeys = {
  all: ['admin'] as const,
  petsRoot: () => [...adminKeys.all, 'pets'] as const,
  pets: (query: string) => [...adminKeys.petsRoot(), query] as const,
  postsRoot: () => [...adminKeys.all, 'posts'] as const,
  posts: (query: string) => [...adminKeys.postsRoot(), query] as const,
}
