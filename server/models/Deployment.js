import mongoose from 'mongoose';
import { DEPLOYMENT_STATUSES, ENVIRONMENTS } from '../utils/constants.js';
import { schemaOptions } from './schemaOptions.js';

const deploymentSchema = new mongoose.Schema(
  {
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    serviceName: { type: String, required: true },
    version: { type: String, required: true, trim: true },
    environment: { type: String, enum: ENVIRONMENTS, required: true },
    status: { type: String, enum: DEPLOYMENT_STATUSES, default: 'In Progress' },
    notes: { type: String, trim: true, default: '' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    completedAt: { type: Date, default: null },
  },
  schemaOptions,
);

deploymentSchema.index(
  { service: 1, environment: 1 },
  { unique: true, partialFilterExpression: { status: 'In Progress' } },
);
deploymentSchema.index({ service: 1, createdAt: -1 });
deploymentSchema.index({ owner: 1, createdAt: -1 });

export const Deployment = mongoose.model('Deployment', deploymentSchema);
