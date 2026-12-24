import { ApiError } from '../utils/ApiError.js';

export function validate(schemas) {
  return (req, res, next) => {
    const validated = {};
    const details = [];

    for (const [part, schema] of Object.entries(schemas)) {
      const result = schema.safeParse(req[part] ?? {});
      if (result.success) {
        validated[part] = result.data;
      } else {
        for (const issue of result.error.issues) {
          details.push({ field: issue.path.join('.') || part, message: issue.message });
        }
      }
    }

    if (details.length > 0) {
      return next(new ApiError(400, 'VALIDATION_ERROR', 'Some fields are invalid', details));
    }
    req.validated = validated;
    return next();
  };
}
