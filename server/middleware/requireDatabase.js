import { isDatabaseConnected } from '../config/database.js';
import { databaseUnavailable } from '../utils/databaseErrors.js';

export function requireDatabase(req, res, next) {
  next(isDatabaseConnected() ? undefined : databaseUnavailable());
}
