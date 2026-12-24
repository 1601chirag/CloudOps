import { getDashboard } from '../services/dashboardService.js';

export async function show(req, res) {
  res.json({ data: await getDashboard(req.validated.query, req.user) });
}
