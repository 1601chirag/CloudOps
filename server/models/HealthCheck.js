import mongoose from 'mongoose';
import { schemaOptions } from './schemaOptions.js';

const SEVEN_DAYS_IN_SECONDS = 7 * 24 * 60 * 60;

const healthCheckSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    healthy: { type: Boolean, required: true },
    statusCode: { type: Number, default: null },
    responseMs: { type: Number, required: true },
    error: { type: String, default: null },
    checkedAt: { type: Date, required: true },
  },
  { ...schemaOptions, timestamps: false },
);

healthCheckSchema.index({ service: 1, checkedAt: -1 });
healthCheckSchema.index({ owner: 1, checkedAt: -1 });
healthCheckSchema.index({ checkedAt: 1 }, { expireAfterSeconds: SEVEN_DAYS_IN_SECONDS });

export const HealthCheck = mongoose.model('HealthCheck', healthCheckSchema);
