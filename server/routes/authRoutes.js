import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { getCurrentUser, logIn, register } from '../controllers/authController.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { ApiError } from '../utils/ApiError.js';
import { loginBody, registerBody } from '../validators/authSchemas.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export function createAuthRouter({ authAttemptLimit }) {
  const router = Router();

  const limitAttempts = rateLimit({
    windowMs: FIFTEEN_MINUTES,
    limit: authAttemptLimit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req, res, next) =>
      next(new ApiError(429, 'TOO_MANY_ATTEMPTS', 'Too many attempts. Try again in 15 minutes')),
  });

  router.post('/register', limitAttempts, validate({ body: registerBody }), register);
  router.post('/login', limitAttempts, validate({ body: loginBody }), logIn);
  router.get('/me', authenticate, getCurrentUser);

  return router;
}
