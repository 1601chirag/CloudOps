import { z } from 'zod';
import { CHECK_INTERVALS, ENVIRONMENTS, SERVICE_STATUSES } from '../utils/constants.js';
import { atLeastOne, listQuery, oneOf, optionalText, requiredText, search } from './common.js';

const MONITOR_URL_RULE = 'Must be a web address such as https://example.com/health, without a password';

function isMonitorUrl(value) {
  if (!URL.canParse(value)) return false;
  const { protocol, username, password } = new URL(value);
  return ['http:', 'https:'].includes(protocol) && !username && !password;
}

const monitorUrl = z.string().trim().max(500).refine(isMonitorUrl);

const serviceFields = z.object({
  name: requiredText(80),
  description: optionalText(500).optional(),
  environment: oneOf(ENVIRONMENTS),
  region: requiredText(60),
  status: oneOf(SERVICE_STATUSES).optional(),
  monitorUrl: z.union([z.literal(''), monitorUrl], { error: MONITOR_URL_RULE }).optional(),
  checkIntervalSeconds: z.coerce
    .number()
    .refine((value) => CHECK_INTERVALS.includes(value), `Must be one of: ${CHECK_INTERVALS.join(', ')}`)
    .optional(),
});

export const createServiceBody = serviceFields;
export const updateServiceBody = atLeastOne(serviceFields);

export const listServicesQuery = listQuery.extend({
  search,
  environment: oneOf(ENVIRONMENTS).optional(),
  status: oneOf(SERVICE_STATUSES).optional(),
});
