export const followUpKeys = {
  all: ['follow-ups'] as const,
  my: () => [...followUpKeys.all, 'my'] as const,
  forPet: (petId: string) =>
    [...followUpKeys.all, 'pet', petId] as const,
}
