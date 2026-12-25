export type ReportTargetType = 'post' | 'comment';
export type ReportReason = 'spam' | 'abuse' | 'illegal' | 'other';
export type ReportAction = 'remove' | 'dismiss';

export type ReportDto = {
  id: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: string;
  detail: string;
  reporterId: string;
  status: 'pending' | 'handled';
  handledAction: ReportAction | null;
  handledAt: string | null;
  createdAt: string;
  targetPreview: string;
  targetExists: boolean;
};

export type CreateReportRequest = {
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  detail?: string;
};

export type CreateReportResponse = {
  id: string;
};

export type HandleReportRequest = {
  action: ReportAction;
};

export type HandleReportResponse = {
  id: string;
  status: 'handled';
  action: ReportAction | null;
  handledAt: string | null;
};

export type PendingReportCount = {
  count: number;
};
