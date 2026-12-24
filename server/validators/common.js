import { z } from 'zod';

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Must be a valid ID');

export const idParams = z.object({ id: objectId });

export const requiredText = (max) =>
  z.string({ error: 'Is required' }).trim().min(1, 'Is required').max(max, `Must be at most ${max} characters`);

export const optionalText = (max) =>
  z.string({ error: 'Must be text' }).trim().max(max, `Must be at most ${max} characters`);

export const oneOf = (values) => z.enum(values, { error: `Must be one of: ${values.join(', ')}` });

export const atLeastOne = (schema) =>
  schema.partial().refine((body) => Object.keys(body).length > 0, 'Provide at least one field to update');

export const listQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const search = z.string().trim().max(100).optional();
