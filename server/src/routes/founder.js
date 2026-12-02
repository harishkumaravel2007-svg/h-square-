import express from 'express';
import { supabase, parseJsonField } from '../supabase.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const { data: founder, error } = await supabase
    .from('founder_info')
    .select('*')
    .limit(1)
    .maybeSingle();

  if (error) {
    return res.status(500).json({ error: error.message });
  }
  if (!founder) {
    return res.status(404).json({ error: 'Founder profile not found.' });
  }

  res.json({
    ...founder,
    areas_of_expertise: parseJsonField(founder.areas_of_expertise_json, [])
  });
});

router.put('/', requireAdmin, async (req, res) => {
  const {
    name,
    designation,
    company,
    tagline,
    location,
    bio,
    photo_url,
    vision,
    linkedin,
    instagram,
    email,
    phone,
    areas_of_expertise
  } = req.body;

  if (!name || !designation || !bio) {
    return res.status(400).json({ error: 'Founder name, designation, and bio are required.' });
  }

  const expertiseArr = parseJsonField(areas_of_expertise, []);
  const now = new Date().toISOString();

  const { data: existing, error: fetchErr } = await supabase
    .from('founder_info')
    .select('id')
    .limit(1)
    .maybeSingle();

  if (fetchErr) {
    return res.status(500).json({ error: fetchErr.message });
  }

  const payload = {
    name,
    designation,
    company: company || 'H SQUARE',
    tagline: tagline || 'Build. Grow. Automate.',
    location: location || 'Theni, Tamil Nadu, India',
    bio,
    photo_url: photo_url || null,
    vision: vision || '',
    linkedin: linkedin || 'https://www.linkedin.com/in/harish-k-303480401/',
    instagram: instagram || 'https://www.instagram.com/_pivo.tech/',
    email: email || 'harishkumaravel2007@gmail.com',
    phone: phone || '+91 99442 45043',
    areas_of_expertise_json: expertiseArr,
    updated_at: now
  };

  if (existing) {
    const { error: updErr } = await supabase
      .from('founder_info')
      .update(payload)
      .eq('id', existing.id);
    if (updErr) return res.status(500).json({ error: updErr.message });
  } else {
    const { error: insErr } = await supabase
      .from('founder_info')
      .insert(payload);
    if (insErr) return res.status(500).json({ error: insErr.message });
  }

  res.json({ message: 'Founder profile updated successfully.' });
});

export default router;
