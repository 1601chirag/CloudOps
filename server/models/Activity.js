import mongoose from 'mongoose';
import { ENTITY_TYPES } from '../utils/constants.js';
import { schemaOptions } from './schemaOptions.js';

const activitySchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    entityType: { type: String, enum: ENTITY_TYPES, required: true },
    entityId: { type: mongoose.Schema.Types.ObjectId, required: true },
    entityName: { type: String, required: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    actorName: { type: String, required: true },
    message: { type: String, required: true },
  },
  { ...schemaOptions, timestamps: { createdAt: true, updatedAt: false } },
);

activitySchema.index({ owner: 1, createdAt: -1 });

export const Activity = mongoose.model('Activity', activitySchema);
