import { InferSchemaType, Schema, model, models } from 'mongoose';

const analyticsEventSchema = new Schema({
  type: { type: String, required: true, enum: ['page_view', 'video_play'], index: true },
  visitorHash: { type: String, required: true, index: true },
  videoPublicId: { type: String, default: undefined, index: true },
  videoTitle: { type: String, default: undefined },
}, { timestamps: { createdAt: true, updatedAt: false } });

analyticsEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 180 });

export type AnalyticsEventRecord = InferSchemaType<typeof analyticsEventSchema>;
const AnalyticsEvent = models.AnalyticsEvent || model('AnalyticsEvent', analyticsEventSchema);
export default AnalyticsEvent;
