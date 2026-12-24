import mongoose from 'mongoose';
import { schemaOptions } from './schemaOptions.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true, select: false },
  },
  schemaOptions,
);

export const User = mongoose.model('User', userSchema);
