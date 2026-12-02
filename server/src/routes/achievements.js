import express from 'express';
import { supabase } from '../supabase.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const { data, error } = await supabase
    .from('achievements')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ achievements: data || [] });
});

router.post('/', requireAdmin, async (req, res) => {
  const { title, category, description, issuer_or_organization, date_awarded, document_url, sort_order } = req.body;

  if (!title || !description) {
    return res.status(400).json({ error: 'Title and description are required.' });
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('achievements')
    .insert({
      title,
      category: category || 'Recognition',
      description,
      issuer_or_organization: issuer_or_organization || '',
      date_awarded: date_awarded || '',
      document_url: document_url || '',
      sort_order: Number(sort_order) || 0,
      created_at: now
    })
    .select('id')
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ message: 'Achievement created successfully.', id: data.id });
});

router.put('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { title, category, description, issuer_or_organization, date_awarded, document_url, sort_order } = req.body;

  const updates = {};
  if (title !== undefined) updates.title = title;
  if (category !== undefined) updates.category = category;
  if (description !== undefined) updates.description = description;
  if (issuer_or_organization !== undefined) updates.issuer_or_organization = issuer_or_organization;
  if (date_awarded !== undefined) updates.date_awarded = date_awarded;
  if (document_url !== undefined) updates.document_url = document_url;
  if (sort_order !== undefined) updates.sort_order = Number(sort_order);

  const { data, error } = await supabase
    .from('achievements')
    .update(updates)
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Achievement not found.' });

  res.json({ message: 'Achievement updated successfully.' });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('achievements')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Achievement not found.' });

  res.json({ message: 'Achievement deleted successfully.' });
});

export default router;
