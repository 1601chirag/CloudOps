import { Deployment } from '../models/Deployment.js';
import { HealthCheck } from '../models/HealthCheck.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { ApiError } from '../utils/ApiError.js';
import { conflictOnDuplicate } from '../utils/databaseErrors.js';
import { containsText, paginate } from '../utils/pagination.js';
import { recordActivity } from './activityService.js';
import { findActiveIncidents, impactOf, isHealthier, syncServiceStatus } from './serviceHealth.js';

function saveUniquely(write) {
  return conflictOnDuplicate(
    write,
    'SERVICE_EXISTS',
    'A service with this name already exists in that environment',
  );
}

export function listServices({ search, environment, status, page, limit }, actor) {
  const filter = { owner: actor.id };
  if (search) filter.$or = [{ name: containsText(search) }, { region: containsText(search) }];
  if (environment) filter.environment = environment;
  if (status) filter.status = status;
  return paginate(Service, filter, { page, limit });
}

export async function getService(id, actor) {
  const service = await Service.findOne({ _id: id, owner: actor.id });
  if (!service) throw new ApiError(404, 'SERVICE_NOT_FOUND', 'Service not found');
  return service;
}

export async function createService({ status = 'Operational', ...fields }, actor) {
  const service = await saveUniquely(() =>
    Service.create({
      ...fields,
      manualStatus: status,
      status,
      owner: actor.id,
      nextCheckAt: fields.monitorUrl ? new Date() : null,
    }),
  );
  await recordActivity(actor, {
    action: 'service.created',
    entityType: 'service',
    entity: service,
    entityName: service.name,
    message: `Added ${service.name} to ${service.environment}`,
  });
  return service;
}

async function assertIncidentsAllow(status, serviceId) {
  const incidents = await findActiveIncidents(serviceId);
  const impact = impactOf(incidents);
  if (!isHealthier(status, impact)) return;

  const blocking = incidents.filter((incident) => isHealthier(status, impactOf([incident])));
  throw new ApiError(
    409,
    'ACTIVE_INCIDENTS',
    `Active incidents keep this service ${impact}. Resolve them first: ${blocking
      .map((incident) => incident.title)
      .join(', ')}`,
  );
}

export async function updateService(id, { status, ...fields }, actor) {
  const service = await getService(id, actor);
  if (status) {
    await assertIncidentsAllow(status, id);
    service.manualStatus = status;
  }

  service.set(fields);
  const detailsChanged = Object.keys(fields).some((field) => service.isModified(field));
  const nameChanged = service.isModified('name');
  if (service.isModified('monitorUrl')) {
    service.set({ lastCheck: null, failingSince: null, failedChecks: 0, checkingUntil: null });
  }
  if (service.isModified('monitorUrl') || service.isModified('checkIntervalSeconds')) {
    service.nextCheckAt = service.monitorUrl ? new Date() : null;
  }
  await saveUniquely(() => service.save());

  if (nameChanged) {
    const rename = [{ service: id }, { serviceName: service.name }, { timestamps: false }];
    await Promise.all([Incident.updateMany(...rename), Deployment.updateMany(...rename)]);
  }
  if (detailsChanged) {
    await recordActivity(actor, {
      action: 'service.updated',
      entityType: 'service',
      entity: service,
      entityName: service.name,
      message: `Updated the details of ${service.name}`,
    });
  }
  if (status) await syncServiceStatus(id, actor);
  return getService(id, actor);
}

export async function deleteService(id, actor) {
  const service = await getService(id, actor);
  const [activeIncidents, runningDeployment] = await Promise.all([
    findActiveIncidents(id),
    Deployment.exists({ service: id, status: 'In Progress' }),
  ]);
  if (activeIncidents.length > 0) {
    throw new ApiError(409, 'ACTIVE_INCIDENTS', 'Resolve the active incidents of this service first');
  }
  if (runningDeployment) {
    throw new ApiError(409, 'DEPLOYMENT_RUNNING', 'Finish the deployment in progress first');
  }

  await service.deleteOne();
  await HealthCheck.deleteMany({ service: id });
  await recordActivity(actor, {
    action: 'service.deleted',
    entityType: 'service',
    entity: service,
    entityName: service.name,
    message: `Deleted ${service.name} from ${service.environment}`,
  });
}
