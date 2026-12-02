import express from 'express';
import { supabase } from '../supabase.js';
import { requireAdmin } from '../middleware/authMiddleware.js';
import { rateLimiter } from '../middleware/rateLimiter.js';

const router = express.Router();

function escapeCsv(val) {
  if (val === null || val === undefined) return '""';
  const str = String(val).replace(/"/g, '""');
  return `"${str}"`;
}

// Public: Submit Contact / Project Enquiry (Lead Capture)
router.post('/submit', rateLimiter(60000, 6), async (req, res) => {
  const {
    full_name,
    email,
    phone,
    business_name,
    city,
    country,
    service_required,
    project_budget,
    message,
    preferred_contact,
    honeypot,
    captcha_answer,
    captcha_expected
  } = req.body;

  if (honeypot) {
    return res.status(400).json({ success: false, error: 'Automated submission rejected.' });
  }
  if (captcha_expected !== undefined && Number(captcha_answer) !== Number(captcha_expected)) {
    return res.status(400).json({ success: false, error: 'Security verification challenge answer is incorrect. Please try again.' });
  }
  if (!full_name || !full_name.trim()) {
    return res.status(400).json({ success: false, error: 'Please enter your full name.' });
  }
  if (!email || !email.trim()) {
    return res.status(400).json({ success: false, error: 'Please enter your email address.' });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
  }
  if (!phone || !phone.trim() || phone.trim().length < 7) {
    return res.status(400).json({ success: false, error: 'Please enter a valid contact phone number (minimum 7 digits).' });
  }
  if (!service_required || !service_required.trim()) {
    return res.status(400).json({ success: false, error: 'Please select the required service.' });
  }
  if (!message || !message.trim() || message.trim().length < 10) {
    return res.status(400).json({ success: false, error: 'Please provide a project description (minimum 10 characters).' });
  }

  const threeMinutesAgo = new Date(Date.now() - 3 * 60 * 1000).toISOString();
  const { data: recentDuplicate, error: dupErr } = await supabase
    .from('enquiries')
    .select('id')
    .eq('email', email.trim().toLowerCase())
    .eq('service_required', service_required)
    .gt('created_at', threeMinutesAgo)
    .limit(1)
    .maybeSingle();

  if (dupErr) {
    return res.status(500).json({ success: false, error: dupErr.message });
  }
  if (recentDuplicate) {
    return res.status(429).json({
      success: false,
      error: 'We have already received your enquiry moments ago. Our team is already reviewing your project details.'
    });
  }

  const now = new Date().toISOString();
  const leadId = `HSQ-LEAD-${Date.now().toString().slice(-6)}`;
  const validContactMethods = ['whatsapp', 'phone', 'email'];
  const contactPref = preferred_contact && validContactMethods.includes(preferred_contact.toLowerCase())
    ? preferred_contact.toLowerCase()
    : 'whatsapp';

  const { data: inserted, error: insErr } = await supabase
    .from('enquiries')
    .insert({
      lead_id: leadId,
      full_name: full_name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      business_name: business_name ? business_name.trim() : null,
      city: city ? city.trim() : null,
      country: country ? country.trim() : 'India',
      service_required,
      project_budget: project_budget || 'Not specified',
      message: message.trim(),
      preferred_contact: contactPref,
      status: 'new',
      created_at: now,
      updated_at: now
    })
    .select('id, lead_id')
    .single();

  if (insErr) {
    return res.status(500).json({ success: false, error: insErr.message });
  }

  console.log(`[Lead Capture] New lead captured: ${leadId} (${full_name.trim()}) for ${service_required}`);

  res.status(201).json({
    success: true,
    message: 'Your project enquiry has been submitted successfully! The H SQUARE team will contact you shortly.',
    enquiryId: inserted.id,
    leadId: inserted.lead_id,
    lead_id: inserted.lead_id
  });
});

// Admin: Export enquiries as CSV
router.get('/admin/export', requireAdmin, async (req, res) => {
  const { data: enquiries, error } = await supabase
    .from('enquiries')
    .select('*')
    .order('id', { ascending: false });

  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }

  const headers = [
    'Lead ID', 'Full Name', 'Business Name', 'Email', 'Phone', 'City',
    'Country', 'Service Required', 'Budget', 'Preferred Contact',
    'Status', 'Message', 'Internal Notes', 'Created At'
  ];

  const rows = (enquiries || []).map(e => [
    escapeCsv(e.lead_id || `HSQ-LEAD-${e.id}`),
    escapeCsv(e.full_name),
    escapeCsv(e.business_name || ''),
    escapeCsv(e.email),
    escapeCsv(e.phone),
    escapeCsv(e.city || ''),
    escapeCsv(e.country || ''),
    escapeCsv(e.service_required),
    escapeCsv(e.project_budget || ''),
    escapeCsv(e.preferred_contact || 'whatsapp'),
    escapeCsv(e.status),
    escapeCsv(e.message),
    escapeCsv(e.notes || ''),
    escapeCsv(e.created_at)
  ].join(','));

  const csvContent = [headers.join(','), ...rows].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="hsquare-client-leads.csv"');
  res.send(csvContent);
});

// Admin: Get all enquiries with filtering
router.get('/admin/all', requireAdmin, async (req, res) => {
  const { status, service, q } = req.query;

  let query = supabase
    .from('enquiries')
    .select('*')
    .order('id', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }
  if (service && service !== 'all') {
    query = query.eq('service_required', service);
  }
  if (q && q.trim()) {
    const term = q.trim();
    query = query.or(`full_name.ilike.%${term}%,business_name.ilike.%${term}%,email.ilike.%${term}%,phone.ilike.%${term}%,lead_id.ilike.%${term}%`);
  }

  const { data: enquiries, error } = await query;
  if (error) {
    return res.status(500).json({ success: false, error: error.message });
  }

  const { data: allRows, error: allErr } = await supabase
    .from('enquiries')
    .select('status');

  if (allErr) {
    return res.status(500).json({ success: false, error: allErr.message });
  }

  const summary = {
    total: (allRows || []).length,
    new: 0,
    contacted: 0,
    in_discussion: 0,
    proposal_sent: 0,
    converted: 0,
    not_interested: 0,
    closed: 0
  };
  for (const row of allRows || []) {
    if (row.status === 'new') summary.new += 1;
    else if (row.status === 'contacted') summary.contacted += 1;
    else if (row.status === 'discussion' || row.status === 'in_discussion') summary.in_discussion += 1;
    else if (row.status === 'proposal_sent') summary.proposal_sent += 1;
    else if (row.status === 'converted') summary.converted += 1;
    else if (row.status === 'not_interested') summary.not_interested += 1;
    else if (row.status === 'closed') summary.closed += 1;
  }

  res.json({
    success: true,
    enquiries: enquiries || [],
    summary
  });
});

// Admin: Update enquiry status & notes
router.patch('/admin/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { status, notes, preferred_contact } = req.body;
  const now = new Date().toISOString();

  const updates = { updated_at: now };
  if (status !== undefined) updates.status = status;
  if (notes !== undefined) updates.notes = notes;
  if (preferred_contact !== undefined) updates.preferred_contact = preferred_contact;

  const { data, error } = await supabase
    .from('enquiries')
    .update(updates)
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) return res.status(500).json({ success: false, error: error.message });
  if (!data) return res.status(404).json({ success: false, error: 'Enquiry not found.' });

  res.json({ success: true, message: 'Enquiry updated successfully.' });
});

// Admin: Delete enquiry
router.delete('/admin/:id', requireAdmin, async (req, res) => {
  const { id } = req.params;
  const { data, error } = await supabase
    .from('enquiries')
    .delete()
    .eq('id', id)
    .select('id')
    .maybeSingle();

  if (error) return res.status(500).json({ success: false, error: error.message });
  if (!data) return res.status(404).json({ success: false, error: 'Enquiry not found.' });

  res.json({ success: true, message: 'Enquiry deleted successfully.' });
});

export default router;
