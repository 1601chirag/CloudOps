import { apiClient } from './apiClient.js';

export async function listIncidents(params, signal) {
  return (await apiClient.get('/incidents', { params, signal })).data;
}

export async function createIncident(fields) {
  return (await apiClient.post('/incidents', fields)).data.data;
}

export async function updateIncident(id, changes) {
  return (await apiClient.patch(`/incidents/${id}`, changes)).data.data;
}

export async function deleteIncident(id) {
  await apiClient.delete(`/incidents/${id}`);
}
