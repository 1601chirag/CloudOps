import mongoose from 'mongoose';
import { INCIDENT_SOURCES, INCIDENT_STATUSES, SEVERITIES } from '../utils/constants.js';
import { schemaOptions } from './schemaOptions.js';

const incidentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    severity: { type: String, enum: SEVERITIES, required: true },
    status: { type: String, enum: INCIDENT_STATUSES, default: 'Open' },
    service: { type: mongoose.Schema.Types.ObjectId, ref: 'Service', required: true },
    serviceName: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    source: { type: String, enum: INCIDENT_SOURCES, default: 'user' },
    resolvedAt: { type: Date, default: null },
  },
  schemaOptions,
);

incidentSchema.index({ service: 1, status: 1 });
incidentSchema.index({ owner: 1, createdAt: -1 });

export const Incident = mongoose.model('Incident', incidentSchema);
