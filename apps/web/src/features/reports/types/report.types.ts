import type {
  CreateReportRequest,
  HandleReportResponse,
  PendingReportCount as SharedPendingReportCount,
  ReportAction as SharedReportAction,
  ReportDto,
  ReportReason as SharedReportReason,
  ReportTargetType as SharedReportTargetType,
} from '@animavita/types'

export type Report = ReportDto
export type ReportTargetType = SharedReportTargetType
export type ReportReason = SharedReportReason
export type ReportAction = SharedReportAction
export type CreateReportInput = CreateReportRequest
export type HandleReportInput = {
  reportId: string
  action: ReportAction
}
export type HandleReportResult = HandleReportResponse
export type PendingReportCount = SharedPendingReportCount
