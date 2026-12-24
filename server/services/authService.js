import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { conflictOnDuplicate } from '../utils/databaseErrors.js';

const BCRYPT_ROUNDS = env.NODE_ENV === 'test' ? 4 : 12;
const JWT_ALGORITHM = 'HS256';

const UNKNOWN_USER_HASH = bcrypt.hashSync('no-such-user', BCRYPT_ROUNDS);

function createSession(user) {
  const token = jwt.sign({}, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: env.JWT_EXPIRES_IN,
    algorithm: JWT_ALGORITHM,
  });
  return { user, token };
}

export async function registerUser({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const user = await conflictOnDuplicate(
    () => User.create({ name, email, passwordHash }),
    'EMAIL_TAKEN',
    'An account with this email already exists',
  );
  return createSession(user);
}

export async function logInUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = await bcrypt.compare(password, user?.passwordHash ?? UNKNOWN_USER_HASH);
  if (!user || !passwordMatches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect');
  }
  return createSession(user);
}

export async function getUserFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, env.JWT_SECRET, { algorithms: [JWT_ALGORITHM] });
  } catch {
    throw new ApiError(401, 'INVALID_TOKEN', 'Your session has expired. Sign in again');
  }

  const user = await User.findById(payload.sub);
  if (!user) throw new ApiError(401, 'INVALID_TOKEN', 'This account no longer exists');
  return user;
}
