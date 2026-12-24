import axios from 'axios';
import { getToken } from './tokenStorage.js';

export const apiClient = axios.create({ baseURL: '/api', timeout: 15_000 });

let handleSessionEnd = () => {};

export function onSessionEnd(handler) {
  handleSessionEnd = handler;
}

export class RequestError extends Error {
  constructor(message, { status, code, fieldErrors = {} } = {}) {
    super(message);
    this.name = 'RequestError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

function toRequestError(error) {
  const status = error.response?.status;
  const body = error.response?.data?.error;
  if (!body) return new RequestError('Cannot reach the server. Check your connection.', { status });

  const fieldErrors = Object.fromEntries(
    (body.details ?? []).map(({ field, message }) => [field, message]),
  );
  return new RequestError(body.message, { status, code: body.code, fieldErrors });
}

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) throw error;
    const requestError = toRequestError(error);
    if (requestError.status === 401 && requestError.code !== 'INVALID_CREDENTIALS') {
      handleSessionEnd();
    }
    throw requestError;
  },
);
