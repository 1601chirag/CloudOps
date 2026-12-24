import { apiClient } from './apiClient.js';

export async function register(details) {
  return (await apiClient.post('/auth/register', details)).data.data;
}

export async function logIn(credentials) {
  return (await apiClient.post('/auth/login', credentials)).data.data;
}

export async function getCurrentUser(signal) {
  return (await apiClient.get('/auth/me', { signal })).data.data;
}
