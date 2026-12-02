import express from 'express';
import { supabase, parseJsonField } from '../supabase.js';
import { requireAdmin } from '../middleware/authMiddleware.js';

const router = express.Router();

// Helper to normalize and validate external project live URLs
function normalizeLiveUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  let str = rawUrl.trim();
  if (!str || str === '#' || str === '/') return null;

  str = str.replace(/^(https?:\/\/)+/i, (m) => m.toLowerCase().startsWith('https') ? 'https://' : 'http://');

  const lower = str.toLowerCase();
  if (lower.startsWith('javascript:') || lower.startsWith('data:') || lower.startsWith('vbscript:') || lower.startsWith('file:')) {
    return null;
  }
  if (
    lower.includes('hsquare.in/portfolio') ||
    lower.includes('pivotech.in/portfolio') ||
    lower.includes('pivotech07.netlify.app/portfolio') ||
    lower.startsWith('/portfolio') ||
    lower.startsWith('portfolio/')
  ) {
    return null;
  }

  if (!/^https?:\/\//i.test(str)) {
    str = `https://${str}`;
  }

  try {
    const parsed = new URL(str);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || !hostname.includes('.') || hostname.endsWith('.')) return null;
    if (hostname.includes('//') || hostname.includes(':')) return null;
    if (hostname === 'localhost' || hostname === '127.0.0.1') return null;

    const parts = hostname.split('.');
    if (parts.some(p => !p || p.length === 0)) return null;
    const tld = parts[parts.length - 1];
    if (!tld || tld.length < 2 || !/^[a-z]{2,}$/i.test(tld)) return null;

    if (parsed.pathname === '/' && !parsed.search && !parsed.hash) {
      return parsed.origin;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

async function attachRelatedReviews(projectsList) {
  if (!projectsList || projectsList.length === 0) return [];
  const projectIds = projectsList.map(p => p.id);

  const { data: reviews } = await supabase
    .from('reviews')
    .select('id, review_id, project_id, reviewer_name, business_name, rating, review_text, website_url, location, is_verified, created_at')
    .in('project_id', projectIds)
    .eq('status', 'approved')
    .eq('is_visible', 1)
    .order('is_verified', { ascending: false })
    .order('id', { ascending: false });

  const byProject = new Map();
  for (const r of reviews || []) {
    if (!byProject.has(r.project_id)) byProject.set(r.project_id, []);
    byProject.get(r.project_id).push(r);
  }

  return projectsList.map(p => formatProject(p, true, byProject.get(p.id) || []));
}

function formatProject(p, includeReviews = true, relatedReviews = []) {
  const result = {
    ...p,
    client_name: p.client_name || '',
    status: p.status || (p.is_published ? 'published' : 'draft'),
    is_published: p.is_published !== undefined ? p.is_published : 1,
    technologies: parseJsonField(p.technologies_json, []),
    screenshots: parseJsonField(p.screenshots_json, []),
    features: parseJsonField(p.features_json, [])
  };

  if (includeReviews) {
    result.related_reviews = relatedReviews;
  }

  return result;
}

// Public: Get published portfolio projects
router.get('/', async (req, res) => {
  const { category, q } = req.query;

  let query = supabase
    .from('projects')
    .select('*')
    .eq('is_published', 1)
    .eq('status', 'published')
    .order('is_featured', { ascending: false })
    .order('sort_order', { ascending: true })
    .order('id', { ascending: false });

  if (category && category !== 'All') {
    query = query.eq('category', category);
  }
  if (q && q.trim()) {
    const term = q.trim();
    query = query.or(`name.ilike.%${term}%,description.ilike.%${term}%,tagline.ilike.%${term}%`);
  }

  const { data: projects, error } = await query;
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }

  const formatted = await attachRelatedReviews(projects || []);
  res.json({ success: true, projects: formatted });
});

// Admin: Get all portfolio projects
router.get('/admin/all', requireAdmin, async (req, res) => {
  const { category, status, q } = req.query;

  let query = supabase
    .from('projects')
    .select('*')
    .order('sort_order', { ascending: true })
    .order('id', { ascending: false });

  if (category && category !== 'All') {
    query = query.eq('category', category);
  }
  if (status && status !== 'all') {
    if (status === 'published') {
      query = query.eq('status', 'published').eq('is_published', 1);
    } else if (status === 'draft') {
      query = query.or('status.eq.draft,is_published.eq.0');
    } else if (status === 'featured') {
      query = query.eq('is_featured', 1);
    } else {
      query = query.eq('status', status);
    }
  }
  if (q && q.trim()) {
    const term = q.trim();
    query = query.or(`name.ilike.%${term}%,client_name.ilike.%${term}%,description.ilike.%${term}%,slug.ilike.%${term}%`);
  }

  const { data: projects, error } = await query;
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }

  const { data: allRows, error: statsErr } = await supabase
    .from('projects')
    .select('status, is_published, is_featured');

  if (statsErr) {
    return res.status(500).json({ success: false, error: statsErr.message });
  }

  const summary = {
    total: (allRows || []).length,
    published: (allRows || []).filter(r => r.status === 'published' && r.is_published === 1).length,
    drafts: (allRows || []).filter(r => r.status === 'draft' || r.is_published === 0).length,
    featured: (allRows || []).filter(r => r.is_featured === 1).length
  };

  const formatted = await attachRelatedReviews(projects || []);
  res.json({
    success: true,
    projects: formatted,
    summary
  });
});

// Public / Admin: Get single project by ID or Slug
router.get('/:idOrSlug', async (req, res) => {
  const { idOrSlug } = req.params;
  const isNumeric = /^\d+$/.test(idOrSlug);

  let query = supabase.from('projects').select('*');
  query = isNumeric ? query.eq('id', Number(idOrSlug)) : query.eq('slug', idOrSlug);

  const { data: project, error } = await query.maybeSingle();
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }
  if (!project) {
    return res.status(404).json({ success: false, error: 'Project not found.' });
  }

  const [formatted] = await attachRelatedReviews([project]);
  res.json({ success: true, project: formatted });
});

// Admin: Create new project
router.post('/', requireAdmin, async (req, res) => {
  const {
    name, slug, category, client_name, tagline, description, case_study,
    technologies, features, image_url, screenshots, live_url, github_url,
    completion_date, is_featured, is_demo_concept, is_published, status, sort_order
  } = req.body;

  if (!name || !name.trim()) {
    return res.status(400).json({ success: false, error: 'Project name / title is required.' });
  }
  if (!category || !category.trim()) {
    return res.status(400).json({ success: false, error: 'Project category is required.' });
  }
  if (!description || !description.trim()) {
    return res.status(400).json({ success: false, error: 'Project description is required.' });
  }

  // Duplicate prevention on name + client_name
  const { data: dupList, error: dupErr } = await supabase
    .from('projects')
    .select('id, client_name')
    .ilike('name', name.trim());

  if (dupErr) {
    return res.status(500).json({ success: false, error: dupErr.message });
  }
  const normalizedClient = (client_name || '').trim().toLowerCase();
  if ((dupList || []).some(d => (d.client_name || '').trim().toLowerCase() === normalizedClient)) {
    return res.status(409).json({
      success: false,
      error: 'A project with this name for the same client already exists in the database.'
    });
  }

  let generatedSlug = (slug && slug.trim())
    ? slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
    : name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

  if (!generatedSlug) {
    generatedSlug = `project-${Date.now().toString().slice(-6)}`;
  }

  const { data: existingSlug } = await supabase
    .from('projects')
    .select('id')
    .eq('slug', generatedSlug)
    .maybeSingle();

  if (existingSlug) {
    generatedSlug = `${generatedSlug}-${Date.now().toString().slice(-4)}`;
  }

  const now = new Date().toISOString();
  const finalStatus = status === 'draft' ? 'draft' : 'published';
  const finalPublished = is_published !== undefined ? (is_published ? 1 : 0) : (finalStatus === 'published' ? 1 : 0);

  const { data: created, error } = await supabase
    .from('projects')
    .insert({
      name: name.trim(),
      slug: generatedSlug,
      category: category.trim(),
      client_name: client_name ? client_name.trim() : null,
      tagline: tagline ? tagline.trim() : '',
      description: description.trim(),
      case_study: case_study ? case_study.trim() : '',
      technologies_json: parseJsonField(technologies, []),
      features_json: parseJsonField(features, []),
      image_url: image_url || '/assets/projects/nexus-portal.svg',
      screenshots_json: parseJsonField(screenshots, []),
      live_url: normalizeLiveUrl(live_url),
      github_url: github_url ? github_url.trim() : null,
      completion_date: completion_date || '',
      is_featured: is_featured ? 1 : 0,
      is_demo_concept: is_demo_concept ? 1 : 0,
      status: finalStatus,
      is_published: finalPublished,
      sort_order: Number(sort_order) || 0,
      created_at: now,
      updated_at: now
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      return res.status(409).json({ success: false, error: 'A project with this slug already exists.' });
    }
    return res.status(500).json({ success: false, error: error.message });
  }

  res.status(201).json({
    success: true,
    message: 'Portfolio project created successfully.',
    id: created.id,
    project: formatProject(created, false)
  });
});

// Admin: Update existing project
router.put('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const {
    name, slug, category, client_name, tagline, description, case_study,
    technologies, features, image_url, screenshots, live_url, github_url,
    completion_date, is_featured, is_demo_concept, is_published, status, sort_order
  } = req.body;

  const { data: existing, error: fetchErr } = await supabase
    .from('projects')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) return res.status(500).json({ success: false, error: fetchErr.message });
  if (!existing) return res.status(404).json({ success: false, error: 'Project not found.' });

  let finalStatus = existing.status || 'published';
  let finalPublished = existing.is_published !== undefined ? existing.is_published : 1;

  if (is_published !== undefined) {
    finalPublished = is_published ? 1 : 0;
    finalStatus = finalPublished ? 'published' : 'draft';
  } else if (status !== undefined) {
    finalStatus = status === 'draft' ? 'draft' : 'published';
    finalPublished = finalStatus === 'published' ? 1 : 0;
  }

  const now = new Date().toISOString();
  const updates = {
    name: name ? name.trim() : existing.name,
    slug: slug ? slug.trim() : existing.slug,
    category: category ? category.trim() : existing.category,
    client_name: client_name !== undefined ? (client_name ? client_name.trim() : null) : existing.client_name,
    tagline: tagline !== undefined ? tagline.trim() : existing.tagline,
    description: description ? description.trim() : existing.description,
    case_study: case_study !== undefined ? case_study.trim() : existing.case_study,
    technologies_json: technologies !== undefined ? parseJsonField(technologies, []) : existing.technologies_json,
    features_json: features !== undefined ? parseJsonField(features, []) : existing.features_json,
    image_url: image_url || existing.image_url,
    screenshots_json: screenshots !== undefined ? parseJsonField(screenshots, []) : existing.screenshots_json,
    live_url: live_url !== undefined ? normalizeLiveUrl(live_url) : existing.live_url,
    github_url: github_url !== undefined ? (github_url ? github_url.trim() : null) : existing.github_url,
    completion_date: completion_date !== undefined ? completion_date : existing.completion_date,
    is_featured: is_featured !== undefined ? (is_featured ? 1 : 0) : existing.is_featured,
    is_demo_concept: is_demo_concept !== undefined ? (is_demo_concept ? 1 : 0) : existing.is_demo_concept,
    status: finalStatus,
    is_published: finalPublished,
    sort_order: sort_order !== undefined ? Number(sort_order) : existing.sort_order,
    updated_at: now
  };

  const { data: updated, error: updErr } = await supabase
    .from('projects')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (updErr) {
    return res.status(500).json({ success: false, error: updErr.message });
  }

  const [formatted] = await attachRelatedReviews([updated]);
  res.json({
    success: true,
    message: 'Portfolio project updated successfully.',
    id: Number(id),
    project: formatted
  });
});

// Admin: Quick toggle Publish vs Draft
router.patch('/:id/publish', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { is_published } = req.body;

  const { data: existing, error: fetchErr } = await supabase
    .from('projects')
    .select('id, is_published')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) return res.status(500).json({ success: false, error: fetchErr.message });
  if (!existing) return res.status(404).json({ success: false, error: 'Project not found.' });

  const newPublished = is_published !== undefined ? (is_published ? 1 : 0) : (existing.is_published ? 0 : 1);
  const newStatus = newPublished ? 'published' : 'draft';
  const now = new Date().toISOString();

  const { error: updErr } = await supabase
    .from('projects')
    .update({ is_published: newPublished, status: newStatus, updated_at: now })
    .eq('id', id);

  if (updErr) return res.status(500).json({ success: false, error: updErr.message });

  res.json({
    success: true,
    message: newPublished ? 'Project published to live portfolio.' : 'Project reverted to draft status.',
    is_published: newPublished,
    status: newStatus
  });
});

// Admin: Toggle featured status
router.patch('/:id/featured', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { is_featured } = req.body;

  const { data: existing, error: fetchErr } = await supabase
    .from('projects')
    .select('id, is_featured')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) return res.status(500).json({ success: false, error: fetchErr.message });
  if (!existing) return res.status(404).json({ success: false, error: 'Project not found.' });

  const newFeatured = is_featured !== undefined ? (is_featured ? 1 : 0) : (existing.is_featured ? 0 : 1);
  const now = new Date().toISOString();

  const { error: updErr } = await supabase
    .from('projects')
    .update({ is_featured: newFeatured, updated_at: now })
    .eq('id', id);

  if (updErr) return res.status(500).json({ success: false, error: updErr.message });

  res.json({
    success: true,
    message: newFeatured ? 'Project marked as Featured.' : 'Featured status removed.',
    is_featured: newFeatured
  });
});

// Admin: Delete project (FK ON DELETE SET NULL also unlinks reviews safely)
router.delete('/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;

  const { error: unlinkErr } = await supabase
    .from('reviews')
    .update({ project_id: null })
    .eq('project_id', id);

  if (unlinkErr) {
    return res.status(500).json({ success: false, error: unlinkErr.message });
  }

  const { data, error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) return res.status(500).json({ success: false, error: error.message });
  if (!data) return res.status(404).json({ success: false, error: 'Project not found.' });

  res.json({ success: true, message: 'Project and review references deleted successfully.' });
});

export default router;
