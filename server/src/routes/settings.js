import express from 'express';
import { supabase } from '../supabase.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const { data: rows, error } = await supabase
    .from('settings')
    .select('key, value, description');

  if (error) {
    return res.status(500).json({ error: error.message });
  }

  const settingsObj = {};
  for (const r of rows || []) {
    settingsObj[r.key] = r.value;
  }
  res.json({ settings: settingsObj });
});

router.put('/', requireAdmin, async (req, res) => {
  const settings = req.body || {};
  const entries = Object.entries(settings).map(([key, value]) => ({
    key,
    value: String(value)
  }));

  if (entries.length > 0) {
    const { error } = await supabase
      .from('settings')
      .upsert(entries, { onConflict: 'key' });
    if (error) {
      return res.status(500).json({ error: error.message });
    }
  }

  res.json({ message: 'Website settings updated successfully.' });
});

export default router;
