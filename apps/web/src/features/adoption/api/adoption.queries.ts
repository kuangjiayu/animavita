export const adoptionRequestKeys = {
  all: ['adoption-requests'] as const,
  list: () => [...adoptionRequestKeys.all, 'list'] as const,
  details: () => [...adoptionRequestKeys.all, 'detail'] as const,
  detail: (id: string) => [...adoptionRequestKeys.details(), id] as const,
}
