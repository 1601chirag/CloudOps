import { checkServiceNow, getServiceChecks } from '../services/monitoringService.js';

export async function show(req, res) {
  res.json({ data: await getServiceChecks(req.validated.params.id, req.user) });
}

export async function checkNow(req, res) {
  res.status(201).json({ data: await checkServiceNow(req.validated.params.id, req.user) });
}
