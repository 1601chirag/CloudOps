import { ApiError } from './ApiError.js';

const DUPLICATE_KEY = 11000;
const CONNECTION_ERROR = /^Mongo(ServerSelection|Network|NetworkTimeout|NotConnected|TopologyClosed)Error$/;

export function databaseUnavailable() {
  return new ApiError(503, 'DATABASE_UNAVAILABLE', 'The database is unavailable. Try again shortly.');
}

export function isConnectionError(error) {
  return CONNECTION_ERROR.test(error.name);
}

export async function conflictOnDuplicate(write, code, message) {
  try {
    return await write();
  } catch (error) {
    if (error.code === DUPLICATE_KEY) throw new ApiError(409, code, message);
    throw error;
  }
}
