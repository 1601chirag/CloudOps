import mongoose from 'mongoose';
import { CHECK_INTERVALS, ENVIRONMENTS, SERVICE_STATUSES } from '../utils/constants.js';
import { schemaOptions } from './schemaOptions.js';

const lastCheckSchema = new mongoose.Schema(
  {
    healthy: Boolean,
    statusCode: Number,
    responseMs: Number,
    error: String,
    checkedAt: Date,
  },
  { _id: false },
);

const serviceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    environment: { type: String, enum: ENVIRONMENTS, required: true },
    region: { type: String, required: true, trim: true },
    manualStatus: { type: String, enum: SERVICE_STATUSES, default: 'Operational' },
    status: { type: String, enum: SERVICE_STATUSES, default: 'Operational' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    monitorUrl: { type: String, trim: true, default: '' },
    checkIntervalSeconds: { type: Number, enum: CHECK_INTERVALS, default: 60 },
    nextCheckAt: { type: Date, default: null },
    checkingUntil: { type: Date, default: null },
    failingSince: { type: Date, default: null },
    failedChecks: { type: Number, default: 0 },
    lastCheck: { type: lastCheckSchema, default: null },
  },
  schemaOptions,
);

serviceSchema.index(
  { owner: 1, name: 1, environment: 1 },
  { unique: true, collation: { locale: 'en', strength: 2 } },
);

serviceSchema.index({ owner: 1, createdAt: -1 });
serviceSchema.index({ nextCheckAt: 1 });

export const Service = mongoose.model('Service', serviceSchema);
