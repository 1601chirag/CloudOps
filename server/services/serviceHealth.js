import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { ACTIVE_INCIDENT_STATUSES, SERVICE_STATUSES } from '../utils/constants.js';
import { recordActivity } from './activityService.js';

const IMPACT_BY_SEVERITY = {
  Low: 'Operational',
  Medium: 'Degraded',
  High: 'Degraded',
  Critical: 'Down',
};

const MAX_SYNC_ATTEMPTS = 5;

export function isHealthier(status, otherStatus) {
  return SERVICE_STATUSES.indexOf(status) < SERVICE_STATUSES.indexOf(otherStatus);
}

export function worstStatus(statuses) {
  return statuses.reduce(
    (worst, status) => (isHealthier(worst, status) ? status : worst),
    'Operational',
  );
}

export function impactOf(incidents) {
  return worstStatus(incidents.map((incident) => IMPACT_BY_SEVERITY[incident.severity]));
}

export function findActiveIncidents(serviceId) {
  return Incident.find({ service: serviceId, status: { $in: ACTIVE_INCIDENT_STATUSES } });
}

export async function syncServiceStatus(serviceId, actor) {
  let service = await Service.findById(serviceId);
  if (!service) return null;
  const previousStatus = service.status;

  for (let attempt = 0; attempt < MAX_SYNC_ATTEMPTS; attempt += 1) {
    const incidents = await findActiveIncidents(serviceId);
    const status = worstStatus([service.manualStatus, impactOf(incidents)]);
    if (status === service.status) break;

    service = await Service.findByIdAndUpdate(serviceId, { status }, { returnDocument: 'after' });
    if (!service) return null;
  }

  if (service.status !== previousStatus) {
    await recordActivity(actor, {
      action: 'service.status_changed',
      entityType: 'service',
      entity: service,
      entityName: service.name,
      message: `${service.name} changed from ${previousStatus} to ${service.status}`,
    });
  }
  return service;
}
