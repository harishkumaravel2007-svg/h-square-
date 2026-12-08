import express from 'express';
import { supabase } from '../supabase.js';
import { comparePassword, hashPassword, generateToken } from '../auth.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Check if initial admin has been created
router.get('/setup-status', async (req, res) => {
  const { count, error } = await supabase
    .from('admin_users')
    .select('id', { count: 'exact', head: true });

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  res.json({ isSetup: (count || 0) > 0 });
});

// Force secure initial admin setup (disabled once an admin exists)
router.post('/setup', async (req, res) => {
  const { count, error: countErr } = await supabase
    .from('admin_users')
    .select('id', { count: 'exact', head: true });

  if (countErr) {
    return res.status(500).json({ error: countErr.message });
  }
  if ((count || 0) > 0) {
    return res.status(403).json({ error: 'Administrative setup has already been completed. Please log in.' });
  }

  const { username, password, email } = req.body;

  if (!username || !password || !email) {
    return res.status(400).json({ error: 'Username, password, and email are required.' });
  }
  if (username.trim().length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters long.' });
  }
  if (password.length < 4) {
    return res.status(400).json({ error: 'Password must be at least 4 characters long.' });
  }

  const hash = hashPassword(password);
  const now = new Date().toISOString();

  const { data: created, error } = await supabase
    .from('admin_users')
    .insert({
      username: username.trim(),
      password_hash: hash,
      email: email.trim().toLowerCase(),
      created_at: now,
      updated_at: now
    })
    .select('id, username, email')
    .single();

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  const token = generateToken({
    id: created.id,
    username: created.username,
    email: created.email
  });

  return res.status(201).json({
    message: 'Initial administrator account created securely.',
    token,
    user: created
  });
});

router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  const { data: user, error } = await supabase
    .from('admin_users')
    .select('*')
    .ilike('username', username.trim())
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials. Access denied.' });
  }

  const isMatch = comparePassword(password, user.password_hash);
  if (!isMatch) {
    return res.status(401).json({ error: 'Invalid credentials. Access denied.' });
  }

  const token = generateToken({
    id: user.id,
    username: user.username,
    email: user.email
  });

  return res.json({
    message: 'Authentication successful.',
    token,
    user: {
      id: user.id,
      username: user.username,
      email: user.email
    }
  });
});

router.get('/me', requireAdmin, async (req, res) => {
  const { data: user, error } = await supabase
    .from('admin_users')
    .select('id, username, email, created_at')
    .eq('id', req.user.id)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  if (!user) {
    return res.status(404).json({ error: 'User not found.' });
  }
  return res.json({ user });
});

router.post('/change-password', requireAdmin, async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required.' });
  }
  if (newPassword.length < 4) {
    return res.status(400).json({ error: 'New password must be at least 4 characters long.' });
  }

  const { data: user, error } = await supabase
    .from('admin_users')
    .select('*')
    .eq('id', req.user.id)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  if (!user || !comparePassword(currentPassword, user.password_hash)) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }

  const newHash = hashPassword(newPassword);
  const now = new Date().toISOString();

  const { error: updErr } = await supabase
    .from('admin_users')
    .update({ password_hash: newHash, updated_at: now })
    .eq('id', user.id);

  if (updErr) {
    return res.status(500).json({ error: updErr.message });
  }

  return res.json({ message: 'Password updated successfully.' });
});

export default router;
