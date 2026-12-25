import { request } from '../../../api'
import type {
  FollowUp,
  FollowUpStatus,
  SubmitFollowUpInput,
} from '../types/follow-up.types'

export function fetchMyFollowUps(): Promise<FollowUp[]> {
  return request<FollowUp[]>('/follow-ups/my')
}

export function fetchPetFollowUps(petId: string): Promise<FollowUp[]> {
  return request<FollowUp[]>(
    `/pets/${encodeURIComponent(petId)}/follow-ups`,
  )
}

export function submitFollowUp(
  followUpId: string,
  input: SubmitFollowUpInput,
): Promise<{ id: string; status: FollowUpStatus }> {
  return request<{ id: string; status: FollowUpStatus }>(
    `/follow-ups/${encodeURIComponent(followUpId)}/submit`,
    {
      method: 'POST',
      body: JSON.stringify(input),
    },
  )
}
