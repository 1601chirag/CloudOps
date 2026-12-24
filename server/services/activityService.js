import { Activity } from '../models/Activity.js';
import { paginate } from '../utils/pagination.js';

export async function recordActivity(actor, { action, entityType, entity, entityName, message }) {
  try {
    await Activity.create({
      action,
      entityType,
      entityId: entity.id,
      entityName,
      owner: actor.id,
      actorName: actor.name,
      message,
    });
  } catch (error) {
    console.error(`Could not record activity "${action}":`, error);
  }
}

export function listActivities({ entityType, page, limit }, actor) {
  const filter = { owner: actor.id };
  if (entityType) filter.entityType = entityType;
  return paginate(Activity, filter, { page, limit });
}
