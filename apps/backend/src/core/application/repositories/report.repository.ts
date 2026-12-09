import Report from '../../domain/report/report';

export const REPORT_REPOSITORY = 'REPORT_REPOSITORY';

export default interface ReportRepository {
  store(report: Report): Promise<{ id: string }>;
  getById(id: string): Promise<Report | null>;
  /** 管理端列表：待处理与已处理都返回，记录不会因为处理而消失 */
  listAll(limit?: number): Promise<Report[]>;
  /** 管理端角标：待处理数量（只查 count，不拉记录） */
  countPending(): Promise<number>;
}
