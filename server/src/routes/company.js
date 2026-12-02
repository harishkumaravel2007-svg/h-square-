import express from 'express';
import { supabase, parseJsonField } from '../supabase.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const { data: company, error } = await supabase
    .from('company_info')
    .select('*')
    .limit(1)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  if (!company) {
    return res.status(404).json({ error: 'Company details not configured.' });
  }

  res.json({
    ...company,
    values: parseJsonField(company.values_json, [])
  });
});

router.put('/', requireAdmin, async (req, res) => {
  const {
    business_name,
    founder_name,
    tagline,
    business_type,
    location,
    target_market,
    email,
    phone,
    whatsapp,
    website,
    instagram,
    linkedin,
    about_intro,
    mission,
    vision,
    values
  } = req.body;

  if (!business_name || !founder_name || !tagline || !email || !phone) {
    return res.status(400).json({ error: 'Essential business fields are required.' });
  }

  const valuesArr = parseJsonField(values, []);
  const now = new Date().toISOString();

  const { data: existing, error: fetchErr } = await supabase
    .from('company_info')
    .select('id')
    .limit(1)
    .maybeSingle();

  if (fetchErr) {
    return res.status(500).json({ error: fetchErr.message });
  }

  const payload = {
    business_name,
    founder_name,
    tagline,
    business_type,
    location,
    target_market,
    email,
    phone,
    whatsapp,
    website,
    instagram,
    linkedin,
    about_intro,
    mission,
    vision,
    values_json: valuesArr,
    updated_at: now
  };

  if (existing) {
    const { error: updErr } = await supabase
      .from('company_info')
      .update(payload)
      .eq('id', existing.id);
    if (updErr) return res.status(500).json({ error: updErr.message });
  } else {
    const { error: insErr } = await supabase
      .from('company_info')
      .insert(payload);
    if (insErr) return res.status(500).json({ error: insErr.message });
  }

  res.json({ message: 'Company information updated successfully.' });
});

export default router;
