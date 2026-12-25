import { request } from '../../../api'
import type {
  AdoptionAction,
  AdoptionRequest,
  AdoptionRequestDetail,
} from '../types/adoption.types'

export function fetchMyAdoptionRequests(): Promise<AdoptionRequest[]> {
  return request<AdoptionRequest[]>('/adoption-requests/my')
}

export function fetchAdoptionRequestDetail(
  requestId: string,
): Promise<AdoptionRequestDetail> {
  return request<AdoptionRequestDetail>(
    `/adoption-requests/${encodeURIComponent(requestId)}`,
  )
}

export function transitionAdoptionRequest(
  requestId: string,
  action: AdoptionAction,
): Promise<void> {
  return request<void>(
    `/adoption-requests/${encodeURIComponent(requestId)}/${action}`,
    { method: 'PATCH' },
  )
}
