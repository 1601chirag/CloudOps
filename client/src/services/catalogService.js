import { apiClient } from './apiClient.js';

export async function listServices(params, signal) {
  return (await apiClient.get('/services', { params, signal })).data;
}

export async function getService(id, signal) {
  return (await apiClient.get(`/services/${id}`, { signal })).data.data;
}

export async function createService(fields) {
  return (await apiClient.post('/services', fields)).data.data;
}

export async function updateService(id, changes) {
  return (await apiClient.patch(`/services/${id}`, changes)).data.data;
}

export async function deleteService(id) {
  await apiClient.delete(`/services/${id}`);
}

export async function getServiceChecks(id, signal) {
  return (await apiClient.get(`/services/${id}/checks`, { signal })).data.data;
}

export async function checkServiceNow(id) {
  return (await apiClient.post(`/services/${id}/checks`)).data.data;
}
