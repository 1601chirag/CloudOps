import { getUserFromToken } from '../services/authService.js';
import { ApiError } from '../utils/ApiError.js';

export async function authenticate(req, res, next) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new ApiError(401, 'UNAUTHENTICATED', 'Sign in to continue');
  }
  req.user = await getUserFromToken(token);
  next();
}
