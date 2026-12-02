import express from 'express';
import { supabase } from '../supabase.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', async (req, res) => {
  const { data, error } = await supabase
    .from('skills')
    .select('*')
    .eq('is_active', 1)
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ skills: data || [] });
});

router.get('/all', requireAdmin, async (req, res) => {
  const { data, error } = await supabase
    .from('skills')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json({ skills: data || [] });
});

router.post('/', requireAdmin, async (req, res) => {
  const { category, name, level_description, icon_name, sort_order } = req.body;

  if (!category || !name) {
    return res.status(400).json({ error: 'Category and skill name are required.' });
  }

  const { data, error } = await supabase
    .from('skills')
    .insert({
      category,
      name,
      level_description: level_description || 'Technology Area',
      icon_name: icon_name || 'Code2',
      sort_order: Number(sort_order) || 0
    })
    .select('id')
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json({ message: 'Skill created successfully.', id: data.id });
});

router.put('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { category, name, level_description, icon_name, sort_order, is_active } = req.body;

  const updates = {};
  if (category !== undefined) updates.category = category;
  if (name !== undefined) updates.name = name;
  if (level_description !== undefined) updates.level_description = level_description;
  if (icon_name !== undefined) updates.icon_name = icon_name;
  if (sort_order !== undefined) updates.sort_order = Number(sort_order);
  if (is_active !== undefined) updates.is_active = Number(is_active);

  const { data, error } = await supabase
    .from('skills')
    .update(updates)
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Skill not found.' });

  res.json({ message: 'Skill updated successfully.' });
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('skills')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Skill not found.' });

  res.json({ message: 'Skill deleted successfully.' });
});

export default router;
