import { logInUser, registerUser } from '../services/authService.js';

export async function register(req, res) {
  res.status(201).json({ data: await registerUser(req.validated.body) });
}

export async function logIn(req, res) {
  res.json({ data: await logInUser(req.validated.body) });
}

export function getCurrentUser(req, res) {
  res.json({ data: req.user });
}
