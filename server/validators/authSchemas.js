import { z } from 'zod';
import { requiredText } from './common.js';

const MAX_PASSWORD_BYTES = 72;

const email = z
  .string({ error: 'Is required' })
  .trim()
  .toLowerCase()
  .max(254)
  .pipe(z.email('Must be a valid email address'));

export const registerBody = z.object({
  name: requiredText(80),
  email,
  password: z
    .string({ error: 'Is required' })
    .min(8, 'Must be at least 8 characters')
    .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, 'Is too long'),
});

export const loginBody = z.object({
  email,
  password: z.string({ error: 'Is required' }).min(1, 'Is required'),
});
