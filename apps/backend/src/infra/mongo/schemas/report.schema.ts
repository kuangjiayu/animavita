import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, SchemaTimestampsConfig, Types } from 'mongoose';
import { MongoUser } from './user.schema';

@Schema({ timestamps: true, collection: 'reports' })
export class MongoReport {
  @Prop({ required: true, type: Types.ObjectId, ref: MongoUser.name })
  reporterId: Types.ObjectId;

  @Prop({ required: true, enum: ['post', 'comment'] })
  targetType: 'post' | 'comment';

  @Prop({ required: true })
  targetId: string;

  @Prop({ required: true, enum: ['spam', 'abuse', 'illegal', 'other'] })
  reason: 'spam' | 'abuse' | 'illegal' | 'other';

  @Prop({ default: '' })
  detail: string;

  @Prop({ required: true, enum: ['pending', 'handled'], default: 'pending' })
  status: 'pending' | 'handled';

  /**
   * 处理动作，历史数据可能为 null（只有已处理但没记录动作）。
   * 不设 default: null —— Mongoose 的 enum 校验不接受 null，缺省字段即可。
   */
  @Prop({ type: String, enum: ['remove', 'dismiss'] })
  handledAction: 'remove' | 'dismiss' | null;

  @Prop({ type: Date })
  handledAt: Date | null;
}

export type ReportDocument = HydratedDocument<MongoReport> &
  SchemaTimestampsConfig;

export const ReportSchema = SchemaFactory.createForClass(MongoReport);
ReportSchema.index({ status: 1, createdAt: -1 });
