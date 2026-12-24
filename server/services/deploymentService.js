import { Deployment } from '../models/Deployment.js';
import { ApiError } from '../utils/ApiError.js';
import { conflictOnDuplicate } from '../utils/databaseErrors.js';
import { containsText, paginate } from '../utils/pagination.js';
import { recordActivity } from './activityService.js';
import { getService } from './catalogService.js';

const DETAILS = [{ path: 'service', select: 'name environment status' }];

export function listDeployments({ search, status, environment, service, page, limit }, actor) {
  const filter = { owner: actor.id };
  if (search) filter.$or = [{ version: containsText(search) }, { serviceName: containsText(search) }];
  if (status) filter.status = status;
  if (environment) filter.environment = environment;
  if (service) filter.service = service;
  return paginate(Deployment, filter, { page, limit, populate: DETAILS });
}

export async function getDeployment(id, actor) {
  const deployment = await Deployment.findOne({ _id: id, owner: actor.id }).populate(DETAILS);
  if (!deployment) throw new ApiError(404, 'DEPLOYMENT_NOT_FOUND', 'Deployment not found');
  return deployment;
}

function recordDeploymentActivity(actor, deployment, action, message) {
  return recordActivity(actor, {
    action: `deployment.${action}`,
    entityType: 'deployment',
    entity: deployment,
    entityName: `${deployment.serviceName} ${deployment.version}`,
    message,
  });
}

export async function createDeployment(fields, actor) {
  const service = await getService(fields.service, actor);
  const deployment = await conflictOnDuplicate(
    () =>
      Deployment.create({
        ...fields,
        serviceName: service.name,
        owner: actor.id,
        completedAt: fields.status === 'In Progress' ? null : new Date(),
      }),
    'DEPLOYMENT_RUNNING',
    `${service.name} already has a deployment in progress in ${fields.environment}`,
  );

  const target = `${deployment.serviceName} ${deployment.version} to ${deployment.environment}`;
  const message =
    deployment.status === 'In Progress'
      ? `Started deploying ${target}`
      : `Recorded a ${deployment.status.toLowerCase()} deployment of ${target}`;
  await recordDeploymentActivity(actor, deployment, 'created', message);
  return getDeployment(deployment.id, actor);
}

export async function completeDeployment(id, status, actor) {
  const deployment = await Deployment.findOneAndUpdate(
    { _id: id, owner: actor.id, status: 'In Progress' },
    { status, completedAt: new Date() },
    { returnDocument: 'after' },
  );
  if (!deployment) {
    const existing = await getDeployment(id, actor);
    throw new ApiError(409, 'DEPLOYMENT_FINISHED', `This deployment already finished as ${existing.status}`);
  }

  const outcome = status === 'Successful' ? 'succeeded' : 'failed';
  await recordDeploymentActivity(
    actor,
    deployment,
    outcome,
    `Deployment of ${deployment.serviceName} ${deployment.version} to ${deployment.environment} ${outcome}`,
  );
  return getDeployment(id, actor);
}
