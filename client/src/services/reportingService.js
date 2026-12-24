import { apiClient } from './apiClient.js';

export async function getDashboard({ days }, signal) {
  const { timeZone: timezone } = Intl.DateTimeFormat().resolvedOptions();
  return (await apiClient.get('/dashboard', { params: { days, timezone }, signal })).data.data;
}

export async function listActivities(params, signal) {
  return (await apiClient.get('/activities', { params, signal })).data;
}
