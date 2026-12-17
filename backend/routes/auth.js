const crypto = require('crypto');
const express = require('express');
const nodemailer = require('nodemailer');
const db = require('../database');

const router = express.Router();
const cookieName = 'sociosolve_session';
const sessionSecret = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const sessionDuration = 8 * 60 * 60;
const resetDuration = 15 * 60 * 1000;
const resetMessage = 'If an account exists for that email, a password reset link will be sent.';
const maxLoginAttempts = 5;
const loginLockoutDuration = 15 * 60 * 1000;
const loginAttempts = new Map();
const indianStatesAndTerritories = new Set([
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar',
  'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa',
  'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka',
  'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim',
  'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
]);
const allowedGenders = new Set(['Female', 'Male', 'Non-binary', 'Prefer not to say']);

function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return new Promise((resolve, reject) => {
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

async function verifyPassword(password, storedHash) {
  if (typeof storedHash !== 'string') return false;
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !/^[a-f0-9]{128}$/i.test(expectedHex || '')) return false;

  const actual = await hashPassword(password, salt);
  const actualBuffer = Buffer.from(actual.split(':')[1], 'hex');
  const expectedBuffer = Buffer.from(expectedHex, 'hex');
  return crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}

function createSession(user) {
  const payload = Buffer.from(JSON.stringify({
    id: user.id,
    exp: Math.floor(Date.now() / 1000) + sessionDuration
  })).toString('base64url');
  const signature = crypto.createHmac('sha256', sessionSecret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function readSession(req) {
  const cookieHeader = req.headers.cookie || '';
  const token = cookieHeader.split(';').map(value => value.trim())
    .find(value => value.startsWith(`${cookieName}=`))
    ?.slice(cookieName.length + 1);
  if (!token) return null;

  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;

  const expected = crypto.createHmac('sha256', sessionSecret).update(payload).digest();
  let actual;
  try {
    actual = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;

  try {
    const session = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return Number.isInteger(session.id) && session.exp > Math.floor(Date.now() / 1000)
      ? session
      : null;
  } catch {
    return null;
  }
}

function setSessionCookie(res, token) {
  res.cookie(cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: sessionDuration * 1000,
    path: '/'
  });
}

async function getPublicUser(userId) {
  const users = await db.query(
    'SELECT id, name, email, date_of_birth, gender, state, village, role FROM users WHERE id = ?',
    [userId]
  );
  return users[0] || null;
}

function getMailer() {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASSWORD) return null;

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT || 587),
    secure: Number(SMTP_PORT || 587) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD }
  });
}

router.post('/register', async (req, res) => {
  try {
    const body = req.body || {};
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const dateOfBirth = typeof body.dateOfBirth === 'string' ? body.dateOfBirth : '';
    const gender = typeof body.gender === 'string' ? body.gender : '';
    const state = typeof body.state === 'string' ? body.state : '';
    const village = typeof body.village === 'string' ? body.village.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || name.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
      return res.status(400).json({ success: false, error: 'Enter a valid name and email address.' });
    }
    const birthDate = new Date(`${dateOfBirth}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)
      || Number.isNaN(birthDate.getTime())
      || birthDate.toISOString().slice(0, 10) !== dateOfBirth
      || birthDate > new Date(new Date().toISOString().slice(0, 10))) {
      return res.status(400).json({ success: false, error: 'Enter a valid date of birth that is not in the future.' });
    }
    if (!allowedGenders.has(gender) || !indianStatesAndTerritories.has(state) || !village || village.length > 150) {
      return res.status(400).json({ success: false, error: 'Select a valid gender and Indian state or territory, and enter your village.' });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ success: false, error: 'Password must be between 8 and 128 characters.' });
    }

    const passwordHash = await hashPassword(password);
    const result = await db.query(
      'INSERT INTO users (name, email, date_of_birth, gender, state, village, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [name, email, dateOfBirth, gender, state, village, passwordHash]
    );
    const user = await getPublicUser(result.insertId);
    setSessionCookie(res, createSession(user));
    res.status(201).json({ success: true, user });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY' || err.code?.startsWith('SQLITE_CONSTRAINT')) {
      return res.status(409).json({ success: false, error: 'An account with this email already exists.' });
    }
    console.error('Error registering user:', err);
    res.status(500).json({ success: false, error: 'Unable to create your account right now.' });
  }
});

router.post('/login', async (req, res) => {
  try {
    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    const now = Date.now();
    const attempts = loginAttempts.get(email);
    if (attempts?.lockedUntil > now) {
      const retryAfterSeconds = Math.ceil((attempts.lockedUntil - now) / 1000);
      res.set('Retry-After', String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        error: 'Too many failed sign-in attempts. Please try again in 15 minutes.',
        retryAfterSeconds
      });
    }
    if (attempts?.lockedUntil) loginAttempts.delete(email);
    if (attempts?.windowStartedAt && now - attempts.windowStartedAt >= loginLockoutDuration) {
      loginAttempts.delete(email);
    }

    const users = await db.query(
      'SELECT id, name, email, date_of_birth, gender, state, village, role, password_hash FROM users WHERE email = ?',
      [email]
    );
    const account = users[0];
    if (!account || !(await verifyPassword(password, account.password_hash))) {
      const currentAttempts = loginAttempts.get(email) || { failures: 0, windowStartedAt: now };
      currentAttempts.failures += 1;
      if (currentAttempts.failures >= maxLoginAttempts) {
        currentAttempts.lockedUntil = Date.now() + loginLockoutDuration;
        loginAttempts.set(email, currentAttempts);
        res.set('Retry-After', String(Math.ceil(loginLockoutDuration / 1000)));
        return res.status(429).json({
          success: false,
          error: 'Too many failed sign-in attempts. Please try again in 15 minutes.',
          retryAfterSeconds: Math.ceil(loginLockoutDuration / 1000)
        });
      }
      loginAttempts.set(email, currentAttempts);
      return res.status(401).json({
        success: false,
        error: 'Email or password is incorrect.',
        attemptsRemaining: maxLoginAttempts - currentAttempts.failures
      });
    }

    loginAttempts.delete(email);
    const user = {
      id: account.id,
      name: account.name,
      email: account.email,
      date_of_birth: account.date_of_birth,
      gender: account.gender,
      state: account.state,
      village: account.village,
      role: account.role
    };
    setSessionCookie(res, createSession(user));
    res.json({ success: true, user });
  } catch (err) {
    console.error('Error signing in user:', err);
    res.status(500).json({ success: false, error: 'Unable to sign in right now.' });
  }
});

router.post('/forgot-password', async (req, res) => {
  const mailer = getMailer();
  if (!mailer || !process.env.SMTP_FROM) {
    return res.status(503).json({
      success: false,
      error: 'Password reset email is not configured. Please contact the administrator.'
    });
  }

  try {
    const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 150) {
      return res.status(400).json({ success: false, error: 'Enter a valid email address.' });
    }

    const accounts = await db.query('SELECT id FROM users WHERE email = ?', [email]);
    if (!accounts.length) {
      return res.json({ success: true, message: resetMessage });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = Date.now() + resetDuration;
    await db.query(
      'UPDATE users SET password_reset_token_hash = ?, password_reset_expires_at = ? WHERE id = ?',
      [tokenHash, expiresAt, accounts[0].id]
    );

    const appUrl = (process.env.APP_URL || 'http://localhost:5000').replace(/\/+$/, '');
    const resetUrl = `${appUrl}/#reset=${token}`;
    try {
      await mailer.sendMail({
        from: process.env.SMTP_FROM,
        to: email,
        subject: 'Reset your SocioSolve password',
        text: `Use this link to reset your SocioSolve password. It expires in 15 minutes:\n\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`
      });
    } catch (err) {
      await db.query(
        'UPDATE users SET password_reset_token_hash = NULL, password_reset_expires_at = NULL WHERE id = ? AND password_reset_token_hash = ?',
        [accounts[0].id, tokenHash]
      );
      throw err;
    }

    res.json({ success: true, message: resetMessage });
  } catch (err) {
    console.error('Error sending password reset email:', err);
    res.status(500).json({ success: false, error: 'Unable to send a password reset email right now.' });
  }
});

router.post('/reset-password', async (req, res) => {
  try {
    const body = req.body || {};
    const token = typeof body.token === 'string' ? body.token : '';
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[a-f0-9]{64}$/i.test(token)) {
      return res.status(400).json({ success: false, error: 'This reset link is invalid or has expired.' });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ success: false, error: 'Password must be between 8 and 128 characters.' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const passwordHash = await hashPassword(password);
    const result = await db.query(
      'UPDATE users SET password_hash = ?, password_reset_token_hash = NULL, password_reset_expires_at = NULL WHERE password_reset_token_hash = ? AND password_reset_expires_at > ?',
      [passwordHash, tokenHash, Date.now()]
    );
    if (!result.affectedRows) {
      return res.status(400).json({ success: false, error: 'This reset link is invalid or has expired.' });
    }

    res.json({ success: true, message: 'Your password has been reset. You can now sign in.' });
  } catch (err) {
    console.error('Error resetting password:', err);
    res.status(500).json({ success: false, error: 'Unable to reset your password right now.' });
  }
});

router.get('/me', async (req, res) => {
  try {
    const session = readSession(req);
    if (!session) return res.status(401).json({ success: false, error: 'Sign in to continue.' });
    const user = await getPublicUser(session.id);
    if (!user) return res.status(401).json({ success: false, error: 'Sign in to continue.' });
    res.json({ success: true, user });
  } catch (err) {
    console.error('Error checking user session:', err);
    res.status(500).json({ success: false, error: 'Unable to verify your session.' });
  }
});

router.post('/logout', (req, res) => {
  res.clearCookie(cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/'
  });
  res.json({ success: true });
});

module.exports = router;
