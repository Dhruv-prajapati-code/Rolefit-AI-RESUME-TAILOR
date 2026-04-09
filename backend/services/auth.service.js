const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');

const SALT_ROUNDS = 10;

/**
 * Register a new user.
 */
async function register({ name, email, password }) {
  // Check if user already exists
  const { rows: existing } = await pool.query(
    'SELECT id FROM users WHERE email = $1 LIMIT 1',
    [email]
  );

  if (existing.length > 0) {
    throw Object.assign(new Error('User with this email already exists.'), { status: 409 });
  }

  const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

  const { rows } = await pool.query(
    'INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id, name, email, created_at',
    [name, email, password_hash]
  );

  const user = rows[0];
  const token = generateToken(user);
  return { user, token };
}

/**
 * Login an existing user.
 */
async function login({ email, password }) {
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE email = $1 LIMIT 1',
    [email]
  );

  const user = rows[0];
  if (!user) {
    throw Object.assign(new Error('Invalid email or password.'), { status: 401 });
  }

  const isMatch = await bcrypt.compare(password, user.password_hash);
  if (!isMatch) {
    throw Object.assign(new Error('Invalid email or password.'), { status: 401 });
  }

  const token = generateToken(user);
  const { password_hash, ...safeUser } = user;
  return { user: safeUser, token };
}

/**
 * Get user profile by ID.
 */
async function getProfile(userId) {
  const { rows } = await pool.query(
    'SELECT id, name, email, created_at FROM users WHERE id = $1',
    [userId]
  );

  if (rows.length === 0) {
    throw Object.assign(new Error('User not found.'), { status: 404 });
  }

  return rows[0];
}

/**
 * Update user profile.
 */
async function updateProfile(userId, { name }) {
  const { rows } = await pool.query(
    'UPDATE users SET name = $1, updated_at = NOW() WHERE id = $2 RETURNING id, name, email, created_at',
    [name, userId]
  );

  if (rows.length === 0) throw new Error('User not found.');
  return rows[0];
}

/**
 * Update user password.
 */
async function updatePassword(userId, { currentPassword, newPassword }) {
  const { rows } = await pool.query(
    'SELECT * FROM users WHERE id = $1',
    [userId]
  );

  const user = rows[0];
  if (!user) {
    throw Object.assign(new Error('User not found.'), { status: 404 });
  }

  const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
  if (!isMatch) {
    throw Object.assign(new Error('Current password is incorrect.'), { status: 401 });
  }

  const password_hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await pool.query(
    'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
    [password_hash, userId]
  );

  return { message: 'Password updated successfully' };
}

/**
 * Delete user account and all associated data.
 */
async function deleteAccount(userId) {
  await pool.query('DELETE FROM users WHERE id = $1', [userId]);
  return { message: 'Account deleted successfully' };
}

/**
 * Generate a JWT token for a user.
 */
function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, name: user.name },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

module.exports = { register, login, getProfile, updateProfile, updatePassword, deleteAccount };
