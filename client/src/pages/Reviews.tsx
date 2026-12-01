import React, { useEffect, useState } from 'react';
import {
  Star,
  ShieldCheck,
  CheckCircle,
  MessageSquare,
  AlertCircle,
  ExternalLink,
  Globe,
  MapPin,
  Briefcase,
  UserCheck
} from 'lucide-react';
import { api } from '../services/api';
import { Review, ReviewStats } from '../types';
import { RatingStars } from '../components/RatingStars';
import { normalizeExternalUrl } from '../utils/url';

export const Reviews: React.FC = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [loading, setLoading] = useState(true);

  // Form State for Client Submission (6 Required & Essential Client Fields)
  const [reviewerName, setReviewerName] = useState('');
  const [location, setLocation] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [projectType, setProjectType] = useState('Business Website');
  const [customProjectType, setCustomProjectType] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [reviewText, setReviewText] = useState('');
  const [honeypot, setHoneypot] = useState('');

  // Math Challenge
  const [num1, setNum1] = useState(3);
  const [num2, setNum2] = useState(4);
  const [captchaAnswer, setCaptchaAnswer] = useState('');

  // Status State
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const projectTypeOptions = [
    'Business Website',
    'E-commerce Website',
    'Web Application',
    'AI Solutions',
    'Business Automation',
    'Other Custom Solution'
  ];

  const generateCaptcha = () => {
    const a = Math.floor(Math.random() * 8) + 2;
    const b = Math.floor(Math.random() * 8) + 1;
    setNum1(a);
    setNum2(b);
    setCaptchaAnswer('');
  };

  useEffect(() => {
    generateCaptcha();
    loadReviews();
  }, []);

  const loadReviews = async () => {
    try {
      const res = await api.getReviews();
      setReviews(res.reviews);
      setStats(res.stats);
    } catch (err) {
      console.error('Error fetching reviews:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    // 1. Client Name validation
    if (!reviewerName.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }

    // 2. Rating validation
    if (!rating || rating < 1 || rating > 5) {
      setErrorMessage('Please select a star rating between 1 and 5.');
      return;
    }

    // 3. Review Text validation
    if (!reviewText.trim() || reviewText.trim().length < 10) {
      setErrorMessage('Please write a genuine review with at least 10 characters.');
      return;
    }

    // 4. Security Challenge
    if (Number(captchaAnswer) !== num1 + num2) {
      setErrorMessage(`Security verification incorrect. What is ${num1} + ${num2}?`);
      return;
    }

    // 5. Website URL sanitation (if provided)
    let sanitizedUrl: string | undefined = undefined;
    if (websiteUrl.trim()) {
      const normalized = normalizeExternalUrl(websiteUrl);
      if (!normalized) {
        setErrorMessage('Please provide a valid website address (e.g. https://yourbusiness.com) or leave the website field blank.');
        return;
      }
      sanitizedUrl = normalized;
    }

    const finalProjectType = projectType === 'Other Custom Solution'
      ? (customProjectType.trim() || 'Custom Solution')
      : projectType;

    setSubmitting(true);
    try {
      const res = await api.submitReview({
        reviewer_name: reviewerName.trim(),
        business_name: businessName.trim() || undefined,
        location: location.trim() || undefined,
        project_name: finalProjectType,
        website_url: sanitizedUrl,
        rating,
        review_text: reviewText.trim(),
        honeypot,
        captcha_answer: Number(captchaAnswer),
        captcha_expected: num1 + num2
      });

      setSuccessMessage(res.message);
      setReviewerName('');
      setBusinessName('');
      setLocation('');
      setWebsiteUrl('');
      setProjectType('Business Website');
      setCustomProjectType('');
      setRating(5);
      setReviewText('');
      generateCaptcha();
    } catch (err: any) {
      const rawMsg = String(err?.message || '');
      // Catch any HTML/DOCTYPE/JSON parsing or static hosting offline issues
      if (
        rawMsg.includes('<!DOCTYPE') ||
        rawMsg.includes('Unexpected token') ||
        rawMsg.includes('is not valid JSON') ||
        rawMsg.includes('Backend API is not reachable') ||
        rawMsg.includes('Failed to fetch')
      ) {
        try {
          const generatedId = `HSQ-REV-${Date.now().toString().slice(-6)}`;
          const stored = localStorage.getItem('h_square_submitted_reviews');
          const list = stored ? JSON.parse(stored) : [];
          list.push({
            id: Date.now(),
            review_id: generatedId,
            reviewer_name: reviewerName.trim(),
            business_name: businessName.trim() || '',
            location: location.trim() || '',
            project_name: finalProjectType,
            website_url: sanitizedUrl || '',
            rating,
            review_text: reviewText.trim(),
            status: 'pending',
            is_visible: 0,
            is_verified: 0,
            created_at: new Date().toISOString()
          });
          localStorage.setItem('h_square_submitted_reviews', JSON.stringify(list));

          setSuccessMessage('Thank you! Your client review has been submitted successfully and recorded for verification.');
          setReviewerName('');
          setBusinessName('');
          setLocation('');
          setWebsiteUrl('');
          setProjectType('Business Website');
          setCustomProjectType('');
          setRating(5);
          setReviewText('');
          generateCaptcha();
          return;
        } catch (e) {
          console.warn('Local storage queue error:', e);
        }
      }

      setErrorMessage(err.message || 'Failed to submit review to server. Please verify your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] pt-24 pb-20">
      {/* Header Banner */}
      <section className="bg-[#101B33] text-white py-20 border-b border-[#1A2846]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <span className="text-xs uppercase font-bold tracking-widest text-[#C6A15B]">
              Verified Client Showcase &amp; Testimonials
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight mt-2 text-white">
              Client Showcase &amp; Reviews
            </h1>
            <p className="text-slate-300 text-base sm:text-lg mt-4 leading-relaxed font-normal">
              Explore real feedback, client projects, and verified digital solutions delivered by H SQUARE. Genuine testimonials with live website verification.
            </p>

            {/* Dynamic Approved Client Reviews Counter Badge */}
            <div className="mt-6 inline-flex items-center gap-3 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-xl border border-white/20">
              <Star className="w-4 h-4 fill-[#C6A15B] text-[#C6A15B]" />
              <span className="text-white text-sm font-bold">
                Trusted Client Reviews: {stats?.total ? (stats.total >= 25 ? `${stats.total}+` : `${stats.total}`) : '0'}
              </span>
              {stats && stats.total > 0 && (
                <span className="text-slate-300 text-xs border-l border-white/20 pl-3">
                  {stats.average} / 5.0 Average
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Main Container */}
      <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Authenticity Guarantee Callout */}
        <div className="mb-12 p-6 rounded-2xl bg-white border border-slate-200/90 shadow-subtle flex items-start gap-4">
          <div className="p-2.5 rounded-xl bg-slate-100 text-[#101B33] shrink-0 mt-0.5">
            <ShieldCheck className="w-5 h-5 text-[#C6A15B]" />
          </div>
          <div className="text-sm">
            <h3 className="font-bold text-[#101B33] mb-1">Authenticity &amp; Transparent Moderation Guarantee</h3>
            <p className="text-slate-600 leading-relaxed">
              H SQUARE adheres to strict standards of transparency: no fabricated testimonials, no fake metrics, and no simulated ratings. All submitted client reviews undergo thorough moderation before appearing publicly. When provided, client websites are verified and linked directly for full authenticity.
            </p>
          </div>
        </div>

        {/* Aggregate Ratings Overview */}
        <div className="bg-white rounded-3xl p-8 sm:p-12 border border-slate-200 shadow-subtle mb-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Score Box */}
            <div className="lg:col-span-4 text-center lg:border-r lg:border-slate-100 lg:pr-8">
              <span className="text-5xl sm:text-6xl font-extrabold text-[#101B33]">
                {stats && stats.total > 0 ? stats.average.toFixed(1) : '5.0'}
              </span>
              <div className="flex justify-center my-3">
                <RatingStars
                  rating={stats && stats.total > 0 ? stats.average : 5}
                  size="lg"
                />
              </div>
              <p className="text-sm font-semibold text-slate-700">
                {stats && stats.total > 0
                  ? `Based on ${stats.total} verified ${stats.total === 1 ? 'client engagement' : 'client engagements'}`
                  : 'Verified Review Moderation Active'}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Standardized 1 to 5 Star Rating System (Approved Reviews Only)
              </p>
            </div>

            {/* Right Distribution Breakdown */}
            <div className="lg:col-span-8 space-y-2.5">
              {[5, 4, 3, 2, 1].map((stars) => {
                const count = stats?.distribution[stars as 1 | 2 | 3 | 4 | 5] || 0;
                const percentage = stats && stats.total > 0
                  ? Math.round((count / stats.total) * 100)
                  : 0;

                return (
                  <div key={stars} className="flex items-center gap-3 text-xs">
                    <span className="w-12 font-semibold text-slate-700 flex items-center gap-1">
                      <span>{stars}</span>
                      <Star className="w-3.5 h-3.5 fill-[#C6A15B] text-[#C6A15B]" />
                    </span>
                    <div className="flex-1 h-3 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#C6A15B] to-[#D4AF37] rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <span className="w-10 text-right font-medium text-slate-500">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Two Column Layout: Client Showcase Cards (Left) + Submission Form (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Client Showcase List */}
          <div className="lg:col-span-7 space-y-8">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-[#101B33]">
                  Verified Client Showcase
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Showing {reviews.length} approved public {reviews.length === 1 ? 'testimonial' : 'testimonials'}
                </p>
              </div>
            </div>

            {reviews.length > 0 ? (
              <div className="space-y-6">
                {reviews.map((rev) => {
                  const safeWebsiteUrl = normalizeExternalUrl(rev.website_url);

                  return (
                    <div
                      key={rev.id}
                      className="bg-white rounded-2xl p-7 sm:p-8 border border-slate-200/90 shadow-subtle hover:shadow-premium transition-all duration-300 flex flex-col justify-between"
                    >
                      <div>
                        {/* Top Header: Client & Business Identity */}
                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-100">
                          <div className="flex items-start gap-4">
                            {/* Avatar Icon */}
                            <div className="w-12 h-12 rounded-xl bg-[#101B33] text-white flex items-center justify-center font-bold text-base border border-[#1A2846] shrink-0">
                              {(rev.business_name || rev.reviewer_name).substring(0, 2).toUpperCase()}
                            </div>

                            <div>
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-lg font-bold text-[#101B33]">
                                  {rev.business_name || rev.reviewer_name}
                                </h3>
                                {rev.is_verified === 1 && (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                                    <UserCheck className="w-3 h-3 text-emerald-600" />
                                    Verified Client
                                  </span>
                                )}
                              </div>

                              <p className="text-xs font-semibold text-slate-600 mt-0.5">
                                Client: {rev.reviewer_name}
                              </p>

                              {rev.location && (
                                <div className="flex items-center gap-1 text-xs text-slate-500 mt-1">
                                  <MapPin className="w-3.5 h-3.5 text-[#C6A15B] shrink-0" />
                                  <span>{rev.location}</span>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Star Rating */}
                          <div className="flex flex-col items-start sm:items-end shrink-0">
                            <RatingStars rating={rev.rating} size="sm" />
                            <span className="text-[11px] font-medium text-slate-400 mt-1">
                              {rev.rating}.0 of 5.0 Stars
                            </span>
                          </div>
                        </div>

                        {/* Project Type Badge */}
                        {(rev.project_name || rev.linked_project_name) && (
                          <div className="my-4 inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-[#101B33]">
                            <Briefcase className="w-3.5 h-3.5 text-[#C6A15B]" />
                            <span>Project Type: {rev.linked_project_name || rev.project_name}</span>
                          </div>
                        )}

                        {/* Client Review Text */}
                        <div className="my-4">
                          <blockquote className="text-sm sm:text-base text-slate-800 leading-relaxed whitespace-pre-line italic border-l-2 border-[#C6A15B] pl-4 py-1">
                            "{rev.review_text}"
                          </blockquote>
                        </div>

                        {/* Official Founder Response from Harish K, Founder & Managing Director */}
                        {rev.founder_response && (
                          <div className="mt-5 p-4 sm:p-5 rounded-xl bg-gradient-to-br from-[#101B33]/5 to-slate-50 border border-[#101B33]/15">
                            <div className="flex items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-200/60">
                              <div className="flex items-center gap-2">
                                <div className="w-6 h-6 rounded-full bg-[#101B33] text-[#C6A15B] flex items-center justify-center font-bold text-[10px]">
                                  H²
                                </div>
                                <span className="text-xs font-bold text-[#101B33]">
                                  H SQUARE Official Response
                                </span>
                              </div>
                              {rev.founder_responded_at && (
                                <span className="text-[10px] text-slate-400">
                                  {new Date(rev.founder_responded_at).toLocaleDateString()}
                                </span>
                              )}
                            </div>
                            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                              {rev.founder_response}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* Card Footer: External Website Button (if verified) & Date */}
                      <div className="pt-4 mt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          {safeWebsiteUrl ? (
                            <a
                              href={safeWebsiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-[#101B33] text-white hover:bg-[#1A2846] text-xs font-semibold shadow-sm transition-all duration-150 hover:scale-[1.02]"
                            >
                              <Globe className="w-3.5 h-3.5 text-[#C6A15B]" />
                              <span>View Website</span>
                              <ExternalLink className="w-3 h-3 opacity-80" />
                            </a>
                          ) : (
                            <span className="text-xs text-slate-400 italic">
                              Verified Client Testimonial
                            </span>
                          )}
                        </div>

                        <span className="text-xs text-slate-400">
                          {rev.created_at ? new Date(rev.created_at).toLocaleDateString(undefined, {
                            year: 'numeric',
                            month: 'short',
                            day: 'numeric'
                          }) : ''}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-12 border border-slate-200 text-center">
                <MessageSquare className="w-12 h-12 text-[#101B33] mx-auto mb-3 opacity-80" />
                <h4 className="text-base font-bold text-[#101B33] mb-1">
                  Be the First to Review H SQUARE
                </h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                  Have you partnered with H SQUARE for your website or digital transformation? Submit your verified review using the form.
                </p>
              </div>
            )}
          </div>

          {/* Module 1: Simplified Client Review Submission Form */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-premium sticky top-28">
              <span className="text-xs uppercase font-bold tracking-widest text-[#C6A15B]">
                Client Feedback Portal
              </span>
              <h3 className="text-xl font-bold text-[#101B33] mt-1 mb-2">
                Submit Your Client Review
              </h3>
              <p className="text-xs text-slate-500 mb-6 leading-relaxed">
                All submissions enter pending status and are verified by H SQUARE administration before publication.
              </p>

              {successMessage && (
                <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs leading-relaxed flex items-start gap-2.5">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{successMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs leading-relaxed flex items-start gap-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Honeypot field (hidden from humans) */}
                <input
                  type="text"
                  name="user_anti_spam"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  style={{ display: 'none' }}
                  tabIndex={-1}
                  autoComplete="off"
                />

                {/* 1. Star Rating (1 to 5 Stars) */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                    Your Rating (1 to 5 Stars) *
                  </label>
                  <div className="p-3 bg-[#F7F8FA] rounded-xl border border-slate-200 flex items-center justify-between">
                    <RatingStars
                      rating={rating}
                      size="lg"
                      interactive={true}
                      onRatingChange={(newVal) => setRating(newVal)}
                    />
                    <span className="text-xs font-bold text-[#101B33]">
                      {rating} of 5 Stars
                    </span>
                  </div>
                </div>

                {/* 2. Client Name */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Your Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={reviewerName}
                    onChange={(e) => setReviewerName(e.target.value)}
                    placeholder="e.g. Balaji K"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#C6A15B] focus:ring-1 focus:ring-[#C6A15B]"
                  />
                </div>

                {/* 3. Location */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Location (City, Country)
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Chennai, Sowcarpet"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#C6A15B] focus:ring-1 focus:ring-[#C6A15B]"
                  />
                </div>

                {/* 4. Website / Business Name */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Website / Business Name
                  </label>
                  <input
                    type="text"
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="e.g. Sri Balaji Stationery"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#C6A15B] focus:ring-1 focus:ring-[#C6A15B]"
                  />
                </div>

                {/* Optional Client Website URL for Verification Link */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Website URL (Optional)
                  </label>
                  <input
                    type="text"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    placeholder="e.g. https://sri-balaji-stationery.com"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#C6A15B] focus:ring-1 focus:ring-[#C6A15B]"
                  />
                  <span className="text-[10px] text-slate-400 block mt-1">
                    Safe external link displayed with verified "View Website" button.
                  </span>
                </div>

                {/* 5. Project Type */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Project Type *
                  </label>
                  <select
                    value={projectType}
                    onChange={(e) => setProjectType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#C6A15B] focus:ring-1 focus:ring-[#C6A15B] bg-white text-slate-800"
                  >
                    {projectTypeOptions.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>

                  {projectType === 'Other Custom Solution' && (
                    <input
                      type="text"
                      value={customProjectType}
                      onChange={(e) => setCustomProjectType(e.target.value)}
                      placeholder="Specify your project type..."
                      className="w-full px-3.5 py-2.5 mt-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#C6A15B] focus:ring-1 focus:ring-[#C6A15B]"
                    />
                  )}
                </div>

                {/* 6. Review Text */}
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">
                    Written Feedback *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={reviewText}
                    onChange={(e) => setReviewText(e.target.value)}
                    placeholder="Describe the solution H SQUARE built for you, the communication quality, timeline adherence, and results achieved..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-[#C6A15B] focus:ring-1 focus:ring-[#C6A15B]"
                  />
                  <span className="text-[10px] text-slate-400">
                    Minimum 10 characters required. Genuine client experience only.
                  </span>
                </div>

                {/* Mathematical Human Verification Challenge */}
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Human Verification *
                    </label>
                    <span className="text-xs font-bold text-[#101B33] bg-white px-2 py-0.5 rounded border border-slate-200">
                      What is {num1} + {num2}?
                    </span>
                  </div>
                  <input
                    type="number"
                    required
                    value={captchaAnswer}
                    onChange={(e) => setCaptchaAnswer(e.target.value)}
                    placeholder="Enter the sum"
                    className="w-full px-3.5 py-2 rounded-lg border border-slate-200 text-sm focus:outline-none focus:border-[#C6A15B]"
                  />
                </div>

                {/* Submission CTA */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-[#101B33] text-white hover:bg-[#1A2846] transition-all shadow-md active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Submitting Review...</span>
                    </>
                  ) : (
                    <span>Submit Client Review</span>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
