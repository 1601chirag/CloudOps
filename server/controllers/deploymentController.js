import {
  createDeployment,
  getDeployment,
  listDeployments,
  completeDeployment,
} from '../services/deploymentService.js';

export async function list(req, res) {
  res.json(await listDeployments(req.validated.query, req.user));
}

export async function getOne(req, res) {
  res.json({ data: await getDeployment(req.validated.params.id, req.user) });
}

export async function create(req, res) {
  res.status(201).json({ data: await createDeployment(req.validated.body, req.user) });
}

export async function complete(req, res) {
  const { params, body } = req.validated;
  res.json({ data: await completeDeployment(params.id, body.status, req.user) });
}
