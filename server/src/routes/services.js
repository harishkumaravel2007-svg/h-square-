import express from 'express';
import { supabase, parseJsonField } from '../supabase.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

function formatService(s) {
  return {
    ...s,
    features: parseJsonField(s.features_json, []),
    benefits: parseJsonField(s.benefits_json, []),
    images: parseJsonField(s.images_json, [])
  };
}

router.get('/', async (req, res) => {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .eq('is_active', 1)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ services: (data || []).map(formatService) });
});

router.get('/all', requireAdmin, async (req, res) => {
  const { data, error } = await supabase
    .from('services')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ services: (data || []).map(formatService) });
});

router.post('/', requireAdmin, async (req, res) => {
  const { slug, category, title, summary, description, features, benefits, images, icon_name, sort_order } = req.body;

  if (!title || !category || !summary || !description) {
    return res.status(400).json({ error: 'Title, category, summary, and description are required.' });
  }

  const finalSlug = slug || title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from('services')
    .insert({
      slug: finalSlug,
      category,
      title,
      summary,
      description,
      features_json: parseJsonField(features, []),
      benefits_json: parseJsonField(benefits, []),
      images_json: parseJsonField(images, []),
      icon_name: icon_name || 'Layers',
      sort_order: Number(sort_order) || 0,
      created_at: now
    })
    .select('id')
    .single();

  if (error) {
    if (error.code === '23505') {
      return res.status(400).json({ error: 'A service with this slug already exists.' });
    }
    return res.status(500).json({ error: error.message });
  }

  res.status(201).json({ message: 'Service created successfully.', id: data.id });
});

router.put('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { slug, category, title, summary, description, features, benefits, images, icon_name, sort_order, is_active } = req.body;

  const updates = {};
  if (slug !== undefined) updates.slug = slug;
  if (category !== undefined) updates.category = category;
  if (title !== undefined) updates.title = title;
  if (summary !== undefined) updates.summary = summary;
  if (description !== undefined) updates.description = description;
  if (features !== undefined) updates.features_json = parseJsonField(features, []);
  if (benefits !== undefined) updates.benefits_json = parseJsonField(benefits, []);
  if (images !== undefined) updates.images_json = parseJsonField(images, []);
  if (icon_name !== undefined) updates.icon_name = icon_name;
  if (sort_order !== undefined) updates.sort_order = Number(sort_order);
  if (is_active !== undefined) updates.is_active = Number(is_active);

  const { data, error } = await supabase
    .from('services')
    .update(updates)
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Service not found.' });

  res.json({ message: 'Service updated successfully.' });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('services')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Service not found.' });

  res.json({ message: 'Service deleted successfully.' });
});

export default router;
