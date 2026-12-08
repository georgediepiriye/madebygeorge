import { InferSchemaType, Schema, model, models } from 'mongoose';

const videoSchema = new Schema({
  publicId: { type: String, required: true, unique: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  category: { type: String, required: true, enum: ['Commercial Spec Ads', 'Comedy & Skits', 'Educational Explainers', 'Stickman Animation'] },
  description: { type: String, required: true, trim: true, maxlength: 240 },
  featured: { type: Boolean, default: false, index: true },
  featuredOrder: { type: Number, default: 0 },
  aspectRatio: { type: String, required: true, enum: ['9:16', '16:9'] },
  duration: { type: Number, default: 0 },
  videoUrl: { type: String, required: true },
  posterUrl: { type: String, required: true },
  cloudinaryCreatedAt: { type: Date },
}, { timestamps: true });

export type VideoRecord = InferSchemaType<typeof videoSchema>;
const Video = models.Video || model('Video', videoSchema);
export default Video;
