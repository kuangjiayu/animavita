export const reportKeys = {
  all: ['reports'] as const,
  list: () => [...reportKeys.all, 'list'] as const,
  pendingCount: () => [...reportKeys.all, 'pending-count'] as const,
}
