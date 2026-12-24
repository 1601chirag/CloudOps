import { ApiError } from '../utils/ApiError.js';
import { databaseUnavailable, isConnectionError } from '../utils/databaseErrors.js';

export function notFound(req, res, next) {
  next(new ApiError(404, 'NOT_FOUND', `Cannot ${req.method} ${req.path}`));
}

function toApiError(error) {
  if (error instanceof ApiError) return error;
  if (error.type === 'entity.parse.failed') {
    return new ApiError(400, 'INVALID_JSON', 'Request body is not valid JSON');
  }
  if (error.type === 'entity.too.large') {
    return new ApiError(413, 'PAYLOAD_TOO_LARGE', 'Request body is too large');
  }
  if (isConnectionError(error)) return databaseUnavailable();
  return null;
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  const apiError = toApiError(error);
  if (!apiError) console.error(`${req.method} ${req.path} failed:`, error);

  const {
    status,
    code,
    message,
    details,
  } = apiError ?? new ApiError(500, 'INTERNAL_ERROR', 'Something went wrong');

  return res.status(status).json({ error: { code, message, details } });
}
