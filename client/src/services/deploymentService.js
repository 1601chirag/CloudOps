import { apiClient } from './apiClient.js';

export async function listDeployments(params, signal) {
  return (await apiClient.get('/deployments', { params, signal })).data;
}

export async function createDeployment(fields) {
  return (await apiClient.post('/deployments', fields)).data.data;
}

export async function completeDeployment(id, status) {
  return (await apiClient.patch(`/deployments/${id}`, { status })).data.data;
}
