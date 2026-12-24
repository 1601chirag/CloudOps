import { z } from 'zod';
import { INCIDENT_STATUSES, SEVERITIES } from '../utils/constants.js';
import { atLeastOne, listQuery, objectId, oneOf, requiredText, search } from './common.js';

const incidentFields = z.object({
  title: requiredText(120),
  description: requiredText(2000),
  severity: oneOf(SEVERITIES),
  service: objectId,
});

export const createIncidentBody = incidentFields;
export const updateIncidentBody = atLeastOne(
  incidentFields.extend({ status: oneOf(INCIDENT_STATUSES) }),
);

export const listIncidentsQuery = listQuery.extend({
  search,
  severity: oneOf(SEVERITIES).optional(),
  status: oneOf([...INCIDENT_STATUSES, 'Active']).optional(),
  service: objectId.optional(),
});
