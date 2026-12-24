import { z } from 'zod';
import { ENTITY_TYPES } from '../utils/constants.js';
import { listQuery, oneOf } from './common.js';

function isTimezone(value) {
  try {
    new Intl.DateTimeFormat('en', { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

export const dashboardQuery = z.object({
  days: z.coerce.number().int().min(1).max(90).default(14),
  timezone: z.string().refine(isTimezone, 'Must be a timezone such as Asia/Kolkata').default('UTC'),
});

export const listActivitiesQuery = listQuery.extend({
  entityType: oneOf(ENTITY_TYPES).optional(),
});
