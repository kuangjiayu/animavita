import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model, Types } from 'mongoose';
import Report from '../../core/domain/report/report';
import ReportRepository from '../../core/application/repositories/report.repository';
import { MongoReport, ReportDocument } from '../mongo/schemas/report.schema';

@Injectable()
export default class MongoReportRepository implements ReportRepository {
  constructor(
    @InjectModel(MongoReport.name)
    private readonly reportModel: Model<ReportDocument>,
  ) {}

  private toEntity(document: ReportDocument): Report {
    return Report.create({
      id: document.id,
      reporterId: document.reporterId.toString(),
      targetType: document.targetType,
      targetId: document.targetId,
      reason: document.reason,
      detail: document.detail,
      status: document.status,
      handledAction: document.handledAction ?? null,
      handledAt: document.handledAt ? new Date(document.handledAt) : null,
      createdAt: new Date(document.createdAt as unknown as string),
    });
  }

  async store(report: Report): Promise<{ id: string }> {
    if (report.id && isValidObjectId(report.id)) {
      await this.reportModel.findByIdAndUpdate(report.id, {
        status: report.status,
        handledAction: report.handledAction,
        handledAt: report.handledAt,
      });

      return { id: report.id };
    }

    const document = await this.reportModel.create({
      reporterId: new Types.ObjectId(report.reporterId),
      targetType: report.targetType,
      targetId: report.targetId,
      reason: report.reason,
      detail: report.detail,
      status: report.status,
    });

    return { id: document.id };
  }

  async getById(id: string): Promise<Report | null> {
    if (!isValidObjectId(id)) return null;

    const document = await this.reportModel.findById(id);

    return document ? this.toEntity(document) : null;
  }

  async listAll(limit = 100): Promise<Report[]> {
    const documents = await this.reportModel
      .find()
      .sort({ createdAt: -1 })
      .limit(limit);

    return documents.map((document) => this.toEntity(document));
  }

  async countPending(): Promise<number> {
    return this.reportModel.countDocuments({ status: 'pending' });
  }
}
