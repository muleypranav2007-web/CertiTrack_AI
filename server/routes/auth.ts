import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { db } from '../db.ts';
import { requireAuth, signAuthToken, verifyAuthToken } from '../middleware/auth.ts';
import type { AuthenticatedRequest } from '../middleware/auth.ts';

const router = Router();

const COOKIE_NAME = 'certitrack_remember';

function setRememberCookie(res: import('express').Response, token: string): void {
  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    maxAge: 14 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

function clearRememberCookie(res: import('express').Response): void {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    partitioned: true,
    path: '/',
  });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

router.post('/register', (req, res) => {
  const { full_name, email, password, confirm_password } = req.body ?? {};

  const trimmedName = typeof full_name === 'string' ? full_name.trim() : '';
  const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';
  const rawConfirm = typeof confirm_password === 'string' ? confirm_password : '';

  if (trimmedName.length < 2) {
    res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    return;
  }
  if (!isValidEmail(trimmedEmail)) {
    res.status(400).json({ error: 'Please provide a valid email address.' });
    return;
  }
  if (rawPassword.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    return;
  }
  if (rawConfirm && rawPassword !== rawConfirm) {
    res.status(400).json({ error: 'Passwords do not match.' });
    return;
  }

  const existing = db
    .prepare('SELECT user_id FROM users WHERE email = ? COLLATE NOCASE')
    .get(trimmedEmail) as { user_id: number } | undefined;

  if (existing) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const passwordHash = bcrypt.hashSync(rawPassword, 10);
  const info = db
    .prepare('INSERT INTO users (full_name, email, password_hash) VALUES (?, ?, ?)')
    .run(trimmedName, trimmedEmail, passwordHash);

  const user = {
    user_id: Number(info.lastInsertRowid),
    full_name: trimmedName,
    email: trimmedEmail,
  };

  const token = signAuthToken(user, false);
  res.status(201).json({ token, user });
});

router.post('/login', (req, res) => {
  const { email, password, remember_me } = req.body ?? {};
  const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  const rawPassword = typeof password === 'string' ? password : '';
  const remember = Boolean(remember_me);

  if (!/^[^\s@]+@[^\s@]+$/.test(trimmedEmail) || !rawPassword) {
    res.status(400).json({ error: 'Please enter both a valid email address and password.' });
    return;
  }

  const userRow = db
    .prepare('SELECT user_id, full_name, email, password_hash, created_at FROM users WHERE email = ? COLLATE NOCASE')
    .get(trimmedEmail) as
    | { user_id: number; full_name: string; email: string; password_hash: string; created_at: string }
    | undefined;

  if (!userRow || !bcrypt.compareSync(rawPassword, userRow.password_hash)) {
    res.status(401).json({ error: 'Invalid email address or password.' });
    return;
  }

  const user = {
    user_id: userRow.user_id,
    full_name: userRow.full_name,
    email: userRow.email,
  };

  const token = signAuthToken(user, remember);
  if (remember) {
    setRememberCookie(res, token);
  } else {
    clearRememberCookie(res);
  }

  res.json({ token, user });
});

router.get('/session', (req, res) => {
  const cookieToken = req.cookies?.[COOKIE_NAME];
  if (!cookieToken || typeof cookieToken !== 'string') {
    res.status(200).json({ authenticated: false });
    return;
  }
  const payload = verifyAuthToken(cookieToken);
  if (!payload) {
    clearRememberCookie(res);
    res.status(200).json({ authenticated: false });
    return;
  }
  const user = db
    .prepare('SELECT user_id, full_name, email FROM users WHERE user_id = ?')
    .get(payload.user_id) as { user_id: number; full_name: string; email: string } | undefined;

  if (!user) {
    clearRememberCookie(res);
    res.status(200).json({ authenticated: false });
    return;
  }

  const freshToken = signAuthToken(user, true);
  res.json({ authenticated: true, token: freshToken, user });
});

router.post('/logout', (_req, res) => {
  clearRememberCookie(res);
  res.json({ message: 'Logged out successfully.' });
});

router.post('/forgot-password', (req, res) => {
  const { email } = req.body ?? {};
  const trimmedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!isValidEmail(trimmedEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  // Never reveal whether an email exists to unauthenticated callers
  res.json({
    message:
      'If an account exists for that email, password reset instructions have been queued. While signed in, you can also update your password anytime from Account Settings.',
  });
});

router.post('/change-password', requireAuth, (req: AuthenticatedRequest, res) => {
  const { current_password, new_password, confirm_password } = req.body ?? {};
  const currentPw = typeof current_password === 'string' ? current_password : '';
  const newPw = typeof new_password === 'string' ? new_password : '';
  const confirmPw = typeof confirm_password === 'string' ? confirm_password : '';

  if (!currentPw || newPw.length < 8) {
    res.status(400).json({ error: 'Provide your current password and a new password of at least 8 characters.' });
    return;
  }
  if (newPw !== confirmPw) {
    res.status(400).json({ error: 'New passwords do not match.' });
    return;
  }

  const userRow = db
    .prepare('SELECT password_hash FROM users WHERE user_id = ?')
    .get(req.user!.user_id) as { password_hash: string } | undefined;

  if (!userRow || !bcrypt.compareSync(currentPw, userRow.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }

  const newHash = bcrypt.hashSync(newPw, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE user_id = ?').run(newHash, req.user!.user_id);

  res.json({ message: 'Password updated successfully.' });
});

router.get('/me', requireAuth, (req: AuthenticatedRequest, res) => {
  res.json({ user: req.user });
});

export default router;
