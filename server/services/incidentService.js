import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { ApiError } from '../utils/ApiError.js';
import { ACTIVE_INCIDENT_STATUSES } from '../utils/constants.js';
import { containsText, paginate } from '../utils/pagination.js';
import { recordActivity } from './activityService.js';
import { getService } from './catalogService.js';
import { syncServiceStatus } from './serviceHealth.js';

const DETAILS = [{ path: 'service', select: 'name environment status' }];

export function listIncidents({ search, severity, status, service, page, limit }, actor) {
  const filter = { owner: actor.id };
  if (search) filter.$or = [{ title: containsText(search) }, { serviceName: containsText(search) }];
  if (severity) filter.severity = severity;
  if (status) filter.status = status === 'Active' ? { $in: ACTIVE_INCIDENT_STATUSES } : status;
  if (service) filter.service = service;
  return paginate(Incident, filter, { page, limit, populate: DETAILS });
}

export async function getIncident(id, actor) {
  const incident = await Incident.findOne({ _id: id, owner: actor.id }).populate(DETAILS);
  if (!incident) throw new ApiError(404, 'INCIDENT_NOT_FOUND', 'Incident not found');
  return incident;
}

function recordIncidentActivity(actor, incident, action, message) {
  return recordActivity(actor, {
    action: `incident.${action}`,
    entityType: 'incident',
    entity: incident,
    entityName: incident.title,
    message,
  });
}

export async function createIncident(fields, actor) {
  const service = await getService(fields.service, actor);
  const incident = await Incident.create({
    ...fields,
    serviceName: service.name,
    owner: actor.id,
  });
  await recordIncidentActivity(
    actor,
    incident,
    'created',
    `Reported "${incident.title}" (${incident.severity}) on ${service.name}`,
  );
  await syncServiceStatus(service.id, actor);
  return getIncident(incident.id, actor);
}

function describeChange(incident, previousStatus) {
  if (incident.status === previousStatus) {
    return ['updated', `Updated the details of "${incident.title}"`];
  }
  if (incident.status === 'Resolved') return ['resolved', `Resolved "${incident.title}"`];
  if (previousStatus === 'Resolved') return ['reopened', `Reopened "${incident.title}"`];
  return ['updated', `Moved "${incident.title}" to ${incident.status}`];
}

export async function updateIncident(id, changes, actor) {
  const incident = await Incident.findOne({ _id: id, owner: actor.id });
  if (!incident) throw new ApiError(404, 'INCIDENT_NOT_FOUND', 'Incident not found');

  const previousStatus = incident.status;
  const previousServiceId = String(incident.service);
  incident.set(changes);
  if (!incident.isModified()) return getIncident(id, actor);

  const serviceId = String(incident.service);
  if (serviceId !== previousServiceId) {
    incident.serviceName = (await getService(serviceId, actor)).name;
  } else if (previousStatus === 'Resolved' && incident.status !== 'Resolved') {
    if (!(await Service.exists({ _id: serviceId }))) {
      throw new ApiError(409, 'SERVICE_DELETED', 'The service was deleted. Choose another to reopen this');
    }
  }

  if (incident.isModified('status')) {
    incident.resolvedAt = incident.status === 'Resolved' ? new Date() : null;
  }
  await incident.save();

  await recordIncidentActivity(actor, incident, ...describeChange(incident, previousStatus));
  await syncServiceStatus(serviceId, actor);
  if (serviceId !== previousServiceId) await syncServiceStatus(previousServiceId, actor);
  return getIncident(id, actor);
}

export async function deleteIncident(id, actor) {
  const incident = await Incident.findOneAndDelete({ _id: id, owner: actor.id });
  if (!incident) throw new ApiError(404, 'INCIDENT_NOT_FOUND', 'Incident not found');
  await recordIncidentActivity(actor, incident, 'deleted', `Deleted "${incident.title}"`);
  await syncServiceStatus(incident.service, actor);
}
