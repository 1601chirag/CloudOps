import {
  createService,
  deleteService,
  getService,
  listServices,
  updateService,
} from '../services/catalogService.js';

export async function list(req, res) {
  res.json(await listServices(req.validated.query, req.user));
}

export async function getOne(req, res) {
  res.json({ data: await getService(req.validated.params.id, req.user) });
}

export async function create(req, res) {
  res.status(201).json({ data: await createService(req.validated.body, req.user) });
}

export async function update(req, res) {
  const { params, body } = req.validated;
  res.json({ data: await updateService(params.id, body, req.user) });
}

export async function remove(req, res) {
  await deleteService(req.validated.params.id, req.user);
  res.status(204).end();
}
