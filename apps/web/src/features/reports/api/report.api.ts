import { request } from '../../../api'
import type {
  CreateReportInput,
  HandleReportInput,
  HandleReportResult,
  PendingReportCount,
  Report,
} from '../types/report.types'

export function createReport(input: CreateReportInput): Promise<{ id: string }> {
  return request<{ id: string }>('/reports', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function fetchReports(): Promise<Report[]> {
  return request<Report[]>('/reports')
}

export function fetchPendingReportCount(): Promise<PendingReportCount> {
  return request<PendingReportCount>('/reports/pending-count')
}

export function handleReport({
  reportId,
  action,
}: HandleReportInput): Promise<HandleReportResult> {
  return request<HandleReportResult>(
    `/reports/${encodeURIComponent(reportId)}/handle`,
    {
      method: 'PATCH',
      body: JSON.stringify({ action }),
    },
  )
}
