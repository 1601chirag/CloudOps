import { listActivities } from '../services/activityService.js';

export async function list(req, res) {
  res.json(await listActivities(req.validated.query, req.user));
}
