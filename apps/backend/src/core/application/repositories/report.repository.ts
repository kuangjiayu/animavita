import Report from '../../domain/report/report';

export const REPORT_REPOSITORY = 'REPORT_REPOSITORY';

export default interface ReportRepository {
  store(report: Report): Promise<{ id: string }>;
  getById(id: string): Promise<Report | null>;
  listPending(limit?: number): Promise<Report[]>;
}
