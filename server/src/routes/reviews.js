import express from 'express';
import { supabase } from '../supabase.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

// Helper to normalize and validate URLs safely
function normalizeAndValidateUrl(url) {
  if (!url || typeof url !== 'string' || !url.trim()) return null;
  let trimmed = url.trim();
  trimmed = trimmed.replace(/^(?:https?:\/\/)+/i, '');
  trimmed = 'https://' + trimmed;

  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol)) return null;
    if (!parsed.hostname || !parsed.hostname.includes('.') || parsed.hostname.endsWith('.')) return null;
    if (parsed.pathname === '/' && !parsed.search && !parsed.hash) {
      return parsed.origin;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

function flattenProjectJoin(row) {
  if (!row) return row;
  const { projects, ...rest } = row;
  return {
    ...rest,
    linked_project_name: projects?.name || null,
    linked_project_slug: projects?.slug || null
  };
}

// Public: Get approved & visible reviews for public showcase & live statistics
router.get('/', async (req, res) => {
  const { project_id } = req.query;

  let query = supabase
    .from('reviews')
    .select('id, review_id, project_id, reviewer_name, business_name, business_logo_url, location, project_name, project_description, rating, review_text, website_url, is_verified, founder_response, founder_responded_at, created_by, created_at, projects(name, slug)')
    .eq('status', 'approved')
    .eq('is_visible', 1)
    .order('is_verified', { ascending: false })
    .order('id', { ascending: false });

  if (project_id) {
    query = query.eq('project_id', project_id);
  }

  const { data: rows, error } = await query;
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }

  // Stats across all approved & visible reviews
  const { data: allApproved, error: statsErr } = await supabase
    .from('reviews')
    .select('rating')
    .eq('status', 'approved')
    .eq('is_visible', 1);

  if (statsErr) {
    return res.status(500).json({ success: false, error: statsErr.message });
  }

  const total = (allApproved || []).length;
  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const r of allApproved || []) {
    sum += Number(r.rating) || 0;
    if (distribution[r.rating] !== undefined) {
      distribution[r.rating] += 1;
    }
  }
  const average = total > 0 ? Number((sum / total).toFixed(1)) : 0;

  res.json({
    success: true,
    reviews: (rows || []).map(flattenProjectJoin),
    stats: {
      total,
      average,
      distribution
    }
  });
});

// Public: Submit a client review (Enters pending status awaiting moderation)
const handleReviewSubmission = async (req, res) => {
  const {
    reviewer_name,
    business_name,
    location,
    project_id,
    project_name,
    project_description,
    website_url,
    rating,
    review_text,
    honeypot,
    captcha_answer,
    captcha_expected
  } = req.body;

  if (honeypot) {
    return res.status(400).json({ success: false, error: 'Automated submission rejected.' });
  }
  if (captcha_expected !== undefined && Number(captcha_answer) !== Number(captcha_expected)) {
    return res.status(400).json({ success: false, error: 'Security challenge answer is incorrect. Please try again.' });
  }
  if (!reviewer_name || !reviewer_name.trim()) {
    return res.status(400).json({ success: false, error: 'Your name is required.' });
  }

  const numericRating = Number(rating);
  if (!numericRating || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ success: false, error: 'Please provide a valid rating between 1 and 5 stars.' });
  }
  if (!review_text || review_text.trim().length < 10) {
    return res.status(400).json({ success: false, error: 'Please provide a genuine review description (minimum 10 characters).' });
  }

  let cleanWebsiteUrl = null;
  if (website_url && website_url.trim()) {
    cleanWebsiteUrl = normalizeAndValidateUrl(website_url);
    if (!cleanWebsiteUrl) {
      return res.status(400).json({ success: false, error: 'Please provide a valid website URL (e.g. https://yourbusiness.com).' });
    }
  }

  let validProjectId = null;
  let finalProjectName = project_name ? project_name.trim() : null;
  if (project_id) {
    const { data: proj } = await supabase
      .from('projects')
      .select('id, name')
      .eq('id', project_id)
      .maybeSingle();
    if (proj) {
      validProjectId = proj.id;
      if (!finalProjectName) finalProjectName = proj.name;
    }
  }

  const clientIp = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '127.0.0.1');
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  // Spam & duplicate prevention
  const { data: textDup } = await supabase
    .from('reviews')
    .select('id')
    .eq('reviewer_name', reviewer_name.trim())
    .eq('review_text', review_text.trim())
    .limit(1)
    .maybeSingle();

  let ipDup = null;
  if (!textDup && business_name && business_name.trim()) {
    const { data: ipMatch } = await supabase
      .from('reviews')
      .select('id')
      .eq('client_ip', clientIp)
      .eq('business_name', business_name.trim())
      .gt('created_at', oneDayAgo)
      .limit(1)
      .maybeSingle();
    ipDup = ipMatch;
  }

  if (textDup || ipDup) {
    return res.status(429).json({
      success: false,
      error: 'A review with this text or from your connection has already been submitted recently. Please allow time for moderation.'
    });
  }

  const now = new Date().toISOString();
  const reviewId = `HSQ-REV-${Date.now().toString().slice(-6)}`;

  const { data: inserted, error } = await supabase
    .from('reviews')
    .insert({
      review_id: reviewId,
      project_id: validProjectId,
      reviewer_name: reviewer_name.trim(),
      business_name: business_name ? business_name.trim() : null,
      location: location ? location.trim() : null,
      project_name: finalProjectName,
      project_description: project_description ? project_description.trim() : null,
      website_url: cleanWebsiteUrl,
      rating: numericRating,
      review_text: review_text.trim(),
      status: 'pending',
      is_visible: 1,
      is_verified: 0,
      created_by: 'client',
      client_ip: clientIp,
      created_at: now,
      updated_at: now
    })
    .select('id, review_id')
    .single();

  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }

  res.status(201).json({
    success: true,
    message: 'Thank you for your review! It has been received and entered pending moderation. Once verified by the H SQUARE team, it will appear publicly.',
    review_id: inserted.review_id,
    reviewId: inserted.review_id,
    id: inserted.id
  });
};

router.post('/submit', rateLimiter(60000, 10), handleReviewSubmission);
router.post('/', rateLimiter(60000, 10), handleReviewSubmission);

// Admin: Get all reviews with moderation summary
router.get('/admin/all', requireAdmin, async (req, res) => {
  const { status, project_id, q } = req.query;

  let query = supabase
    .from('reviews')
    .select('*, projects(name, slug)')
    .order('id', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }
  if (project_id && project_id !== 'all') {
    if (project_id === 'unlinked') {
      query = query.is('project_id', null);
    } else {
      query = query.eq('project_id', project_id);
    }
  }
  if (q && q.trim()) {
    const term = q.trim();
    query = query.or(`reviewer_name.ilike.%${term}%,business_name.ilike.%${term}%,project_name.ilike.%${term}%,review_text.ilike.%${term}%,review_id.ilike.%${term}%`);
  }

  const { data: rows, error } = await query;
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }

  const { data: allRows, error: statsErr } = await supabase
    .from('reviews')
    .select('status, rating');

  if (statsErr) {
    return res.status(500).json({ success: false, error: statsErr.message });
  }

  const total = (allRows || []).length;
  let pending = 0;
  let approved = 0;
  let rejected = 0;
  let ratingSum = 0;
  for (const r of allRows || []) {
    if (r.status === 'pending') pending += 1;
    else if (r.status === 'approved') {
      approved += 1;
      ratingSum += Number(r.rating) || 0;
    } else if (r.status === 'rejected') rejected += 1;
  }

  res.json({
    success: true,
    reviews: (rows || []).map(flattenProjectJoin),
    summary: {
      total,
      pending,
      approved,
      rejected,
      average: approved > 0 ? Number((ratingSum / approved).toFixed(1)) : 0
    }
  });
});

// Admin: Manually add a verified client review
router.post('/admin/add', requireAdmin, async (req, res) => {
  const {
    reviewer_name, business_name, business_logo_url, location,
    project_id, project_name, project_description, rating, review_text,
    website_url, is_verified, is_visible, founder_response
  } = req.body;

  if (!reviewer_name || !reviewer_name.trim()) {
    return res.status(400).json({ success: false, error: 'Client or reviewer name is required.' });
  }
  const numericRating = Number(rating);
  if (!numericRating || numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ success: false, error: 'Rating must be between 1 and 5 stars.' });
  }
  if (!review_text || !review_text.trim()) {
    return res.status(400).json({ success: false, error: 'Client review text is required.' });
  }

  let cleanWebsiteUrl = null;
  if (website_url && website_url.trim()) {
    cleanWebsiteUrl = normalizeAndValidateUrl(website_url);
    if (!cleanWebsiteUrl) {
      return res.status(400).json({ success: false, error: 'Please provide a valid website URL.' });
    }
  }

  let validProjectId = null;
  let finalProjectName = project_name ? project_name.trim() : null;
  if (project_id) {
    const { data: proj } = await supabase
      .from('projects')
      .select('id, name')
      .eq('id', project_id)
      .maybeSingle();
    if (proj) {
      validProjectId = proj.id;
      if (!finalProjectName) finalProjectName = proj.name;
    }
  }

  // Duplicate prevention
  const { data: dupRow, error: dupErr } = await supabase
    .from('reviews')
    .select('id')
    .ilike('reviewer_name', reviewer_name.trim())
    .eq('review_text', review_text.trim())
    .limit(1)
    .maybeSingle();

  if (dupErr) {
    return res.status(500).json({ success: false, error: dupErr.message });
  }
  if (dupRow) {
    return res.status(409).json({
      success: false,
      error: 'A client review with the exact same reviewer name and text already exists.'
    });
  }

  const now = new Date().toISOString();
  const reviewId = `HSQ-REV-${Date.now().toString().slice(-6)}`;
  const founderRespondedAt = founder_response && founder_response.trim() ? now : null;

  const { data: inserted, error } = await supabase
    .from('reviews')
    .insert({
      review_id: reviewId,
      project_id: validProjectId,
      reviewer_name: reviewer_name.trim(),
      business_name: business_name ? business_name.trim() : null,
      business_logo_url: business_logo_url ? business_logo_url.trim() : null,
      location: location ? location.trim() : null,
      project_name: finalProjectName,
      project_description: project_description ? project_description.trim() : null,
      rating: numericRating,
      review_text: review_text.trim(),
      website_url: cleanWebsiteUrl,
      status: 'approved',
      is_visible: is_visible !== undefined ? (is_visible ? 1 : 0) : 1,
      is_verified: is_verified !== undefined ? (is_verified ? 1 : 0) : 1,
      founder_response: founder_response ? founder_response.trim() : null,
      founder_responded_at: founderRespondedAt,
      approved_at: now,
      created_by: 'founder',
      client_ip: 'admin-console',
      created_at: now,
      updated_at: now
    })
    .select('*')
    .single();

  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }

  res.status(201).json({
    success: true,
    message: 'Client review record created and published successfully.',
    review: inserted
  });
});

// Admin: Edit existing review
router.put('/admin/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const {
    reviewer_name, business_name, business_logo_url, location,
    project_id, project_name, project_description, rating, review_text,
    website_url, status, is_visible, is_verified, founder_response
  } = req.body;

  const { data: existing, error: fetchErr } = await supabase
    .from('reviews')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) return res.status(500).json({ success: false, error: fetchErr.message });
  if (!existing) return res.status(404).json({ success: false, error: 'Review record not found.' });

  let cleanWebsiteUrl = existing.website_url;
  if (website_url !== undefined) {
    cleanWebsiteUrl = website_url && website_url.trim() ? normalizeAndValidateUrl(website_url) : null;
    if (website_url && website_url.trim() && !cleanWebsiteUrl) {
      return res.status(400).json({ success: false, error: 'Invalid website URL format.' });
    }
  }

  const numericRating = rating !== undefined ? Number(rating) : existing.rating;
  if (numericRating < 1 || numericRating > 5) {
    return res.status(400).json({ success: false, error: 'Rating must be between 1 and 5.' });
  }

  let validProjectId = existing.project_id;
  if (project_id !== undefined) {
    if (project_id) {
      const { data: proj } = await supabase.from('projects').select('id').eq('id', project_id).maybeSingle();
      validProjectId = proj ? proj.id : null;
    } else {
      validProjectId = null;
    }
  }

  const now = new Date().toISOString();
  let approvedAt = existing.approved_at;
  if (status === 'approved' && !approvedAt) {
    approvedAt = now;
  }

  let founderRespondedAt = existing.founder_responded_at;
  if (founder_response !== undefined) {
    founderRespondedAt = founder_response && founder_response.trim() ? (existing.founder_responded_at || now) : null;
  }

  const updates = {
    reviewer_name: reviewer_name ? reviewer_name.trim() : existing.reviewer_name,
    business_name: business_name !== undefined ? (business_name ? business_name.trim() : null) : existing.business_name,
    business_logo_url: business_logo_url !== undefined ? (business_logo_url ? business_logo_url.trim() : null) : existing.business_logo_url,
    location: location !== undefined ? (location ? location.trim() : null) : existing.location,
    project_id: validProjectId,
    project_name: project_name !== undefined ? (project_name ? project_name.trim() : null) : existing.project_name,
    project_description: project_description !== undefined ? (project_description ? project_description.trim() : null) : existing.project_description,
    rating: numericRating,
    review_text: review_text ? review_text.trim() : existing.review_text,
    website_url: cleanWebsiteUrl,
    status: status || existing.status,
    is_visible: is_visible !== undefined ? (is_visible ? 1 : 0) : existing.is_visible,
    is_verified: is_verified !== undefined ? (is_verified ? 1 : 0) : existing.is_verified,
    founder_response: founder_response !== undefined ? (founder_response ? founder_response.trim() : null) : existing.founder_response,
    founder_responded_at: founderRespondedAt,
    approved_at: approvedAt,
    updated_at: now
  };

  const { data: updated, error: updErr } = await supabase
    .from('reviews')
    .update(updates)
    .eq('id', id)
    .select('*')
    .single();

  if (updErr) {
    return res.status(500).json({ success: false, error: updErr.message });
  }

  res.json({
    success: true,
    message: 'Client review record updated successfully.',
    review: updated
  });
});

// Admin: Link or unlink a review to a portfolio project
router.patch('/admin/:id/link-project', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { project_id } = req.body;

  const { data: existing, error: fetchErr } = await supabase
    .from('reviews')
    .select('id, project_name')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) return res.status(500).json({ success: false, error: fetchErr.message });
  if (!existing) return res.status(404).json({ success: false, error: 'Review not found.' });

  let validProjectId = null;
  let projectName = null;
  if (project_id) {
    const { data: proj } = await supabase.from('projects').select('id, name').eq('id', project_id).maybeSingle();
    if (!proj) {
      return res.status(400).json({ success: false, error: 'Target portfolio project does not exist.' });
    }
    validProjectId = proj.id;
    projectName = proj.name;
  }

  const now = new Date().toISOString();
  const { error: updErr } = await supabase
    .from('reviews')
    .update({
      project_id: validProjectId,
      project_name: projectName || existing.project_name,
      updated_at: now
    })
    .eq('id', id);

  if (updErr) return res.status(500).json({ success: false, error: updErr.message });

  res.json({
    success: true,
    message: validProjectId ? `Review linked to portfolio project "${projectName}".` : 'Review unlinked from project.',
    project_id: validProjectId
  });
});

// Admin: Quick status, visibility & verification toggle
router.patch('/admin/:id/status', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { status, is_verified, is_visible } = req.body;

  if (status && !['pending', 'approved', 'rejected'].includes(status)) {
    return res.status(400).json({ success: false, error: 'Status must be one of: pending, approved, rejected.' });
  }

  const { data: existing, error: fetchErr } = await supabase
    .from('reviews')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) return res.status(500).json({ success: false, error: fetchErr.message });
  if (!existing) return res.status(404).json({ success: false, error: 'Review not found.' });

  const now = new Date().toISOString();
  let approvedAt = existing.approved_at;
  if (status === 'approved' && !approvedAt) {
    approvedAt = now;
  }

  const updates = {
    status: status || existing.status,
    is_verified: is_verified !== undefined ? (is_verified ? 1 : 0) : existing.is_verified,
    is_visible: is_visible !== undefined ? (is_visible ? 1 : 0) : existing.is_visible,
    approved_at: approvedAt,
    updated_at: now
  };

  const { error: updErr } = await supabase
    .from('reviews')
    .update(updates)
    .eq('id', id);

  if (updErr) return res.status(500).json({ success: false, error: updErr.message });
  res.json({ success: true, message: 'Review moderation updated successfully.' });
});

// Admin / Founder: Add or update official Founder Response to a client review
router.patch('/admin/:id/founder-response', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { founder_response } = req.body;

  const { data: existing, error: fetchErr } = await supabase
    .from('reviews')
    .select('id')
    .eq('id', id)
    .maybeSingle();

  if (fetchErr) return res.status(500).json({ success: false, error: fetchErr.message });
  if (!existing) return res.status(404).json({ success: false, error: 'Review not found.' });

  const now = new Date().toISOString();
  const trimmed = founder_response && founder_response.trim() ? founder_response.trim() : null;
  const respondedAt = trimmed ? now : null;

  const { error: updErr } = await supabase
    .from('reviews')
    .update({
      founder_response: trimmed,
      founder_responded_at: respondedAt,
      updated_at: now
    })
    .eq('id', id);

  if (updErr) return res.status(500).json({ success: false, error: updErr.message });

  res.json({
    success: true,
    message: trimmed ? 'Official founder response saved successfully.' : 'Founder response removed successfully.',
    founder_response: trimmed,
    founder_responded_at: respondedAt
  });
});

// Admin: Delete review
router.delete('/admin/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('reviews')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) return res.status(500).json({ success: false, error: error.message });
  if (!data) return res.status(404).json({ success: false, error: 'Review not found.' });

  res.json({ success: true, message: 'Review deleted successfully.' });
});

export default router;
