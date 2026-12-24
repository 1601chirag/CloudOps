import {
  createIncident,
  deleteIncident,
  getIncident,
  listIncidents,
  updateIncident,
} from '../services/incidentService.js';

export async function list(req, res) {
  res.json(await listIncidents(req.validated.query, req.user));
}

export async function getOne(req, res) {
  res.json({ data: await getIncident(req.validated.params.id, req.user) });
}

export async function create(req, res) {
  res.status(201).json({ data: await createIncident(req.validated.body, req.user) });
}

export async function update(req, res) {
  const { params, body } = req.validated;
  res.json({ data: await updateIncident(params.id, body, req.user) });
}

export async function remove(req, res) {
  await deleteIncident(req.validated.params.id, req.user);
  res.status(204).end();
}
