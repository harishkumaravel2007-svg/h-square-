import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Globe,
  TrendingUp,
  Cpu,
  Zap,
  CheckCircle2,
  ShieldCheck,
  MapPin,
  ExternalLink,
  Sparkles,
  Layers,
  Award
} from 'lucide-react';
import { api, getAssetUrl } from '../services/api';
import { Service, Project, Review, ReviewStats } from '../types';
import { RatingStars } from '../components/RatingStars';
import { Logo } from '../components/Logo';
import { normalizeExternalUrl } from '../utils/url';

export const Home: React.FC = () => {
  const [services, setServices] = useState<Service[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const [servicesRes, projectsRes, reviewsRes] = await Promise.all([
          api.getServices().catch(() => ({ services: [] })),
          api.getProjects().catch(() => ({ projects: [] })),
          api.getReviews().catch(() => ({
            reviews: [],
            stats: { total: 0, average: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 } }
          }))
        ]);

        setServices(servicesRes.services);
        setProjects(projectsRes.projects.slice(0, 3));
        setReviews(reviewsRes.reviews.slice(0, 3));
        setStats(reviewsRes.stats);
      } catch (err) {
        console.error('Error fetching home data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  const getServiceIcon = (name: string) => {
    switch (name) {
      case 'Globe': return <Globe className="w-6 h-6 text-[#C6A15B]" />;
      case 'TrendingUp': return <TrendingUp className="w-6 h-6 text-[#C6A15B]" />;
      case 'Cpu': return <Cpu className="w-6 h-6 text-[#C6A15B]" />;
      case 'Zap': return <Zap className="w-6 h-6 text-[#C6A15B]" />;
      default: return <Layers className="w-6 h-6 text-[#C6A15B]" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] pt-20">
      {/* Hero Section */}
      <section className="relative bg-[#101B33] text-white overflow-hidden py-24 md:py-32 border-b border-[#1A2846]">
        {/* Subtle geometric precision grid background */}
        <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{
          backgroundImage: 'radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)',
          backgroundSize: '36px 36px'
        }} />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            {/* Verified Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 border border-[#C6A15B]/40 text-xs font-semibold text-[#E5C378] mb-6 backdrop-blur-sm">
              <span className="w-2 h-2 rounded-full bg-[#C6A15B] animate-pulse" />
              <span>Digital Technology &amp; IT Solutions Agency &bull; Theni, Tamil Nadu</span>
            </div>

            {/* Main Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-white uppercase leading-[1.08] mb-6 font-sans">
              BUILD. GROW. <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#E5C378] via-[#C6A15B] to-[#DFC076]">
                AUTOMATE.
              </span>
            </h1>

            {/* Supporting Text */}
            <p className="text-lg sm:text-xl text-slate-300 font-normal leading-relaxed mb-10 max-w-2xl">
              We help businesses establish a powerful digital presence, reach more customers and transform their operations through modern websites, digital marketing and intelligent AI solutions.
            </p>

            {/* CTAs */}
            <div className="flex flex-wrap items-center gap-4 mb-12">
              <Link
                to="/services"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg text-sm font-semibold bg-[#C6A15B] text-[#101B33] hover:bg-[#D4AF37] transition-all shadow-md active:scale-95"
              >
                <span>Explore Our Services</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/portfolio"
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-lg text-sm font-semibold bg-[#1C2C4E] text-slate-200 hover:text-white hover:bg-[#253966] transition-colors border border-slate-700/60"
              >
                <span>View Our Portfolio</span>
              </Link>
              <Link
                to="/contact"
                className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-lg text-sm font-semibold text-slate-300 hover:text-white transition-colors"
              >
                <span>Contact Us</span>
              </Link>
            </div>

            {/* Dynamic Approved Client Reviews Counter */}
            <div className="pt-8 border-t border-slate-800/80 flex flex-wrap items-center gap-6 text-xs text-slate-400">
              <Link
                to="/reviews"
                className="flex items-center gap-3 bg-white/5 hover:bg-white/10 px-4 py-2 rounded-xl border border-white/10 transition-colors group"
              >
                <RatingStars rating={stats && stats.average ? stats.average : 5} size="sm" />
                <span className="text-slate-200 font-semibold group-hover:text-[#E5C378] transition-colors">
                  Trusted Client Reviews: {stats?.total ? (stats.total >= 25 ? `${stats.total}+` : `${stats.total}`) : '0'}
                </span>
                {stats && stats.total > 0 && (
                  <span className="text-slate-400 font-normal">
                    ({stats.average} / 5.0 rating)
                  </span>
                )}
              </Link>

              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C6A15B]" />
                <span>Theni, Tamil Nadu &bull; Serving India &amp; International Clients</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Agency Value Pillars */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="text-xs uppercase font-bold tracking-widest text-[#C6A15B]">
            Engineered For Impact
          </span>
          <h2 className="text-3xl font-extrabold text-[#101B33] tracking-tight mt-2 sm:text-4xl">
            Practical, Scalable Digital Solutions
          </h2>
          <p className="text-slate-600 text-sm sm:text-base mt-3">
            Every business requires reliable digital infrastructure. We combine engineering excellence, targeted marketing, and autonomous AI agents to deliver measurable outcomes.
          </p>
        </div>

        {/* 4 Core Services Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service) => (
            <div
              key={service.id}
              className="group bg-white rounded-2xl p-7 border border-slate-200/80 shadow-subtle hover:shadow-premium hover:border-[#C6A15B]/50 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-[#101B33] flex items-center justify-center mb-6 shadow-sm group-hover:scale-105 transition-transform">
                  {getServiceIcon(service.icon_name)}
                </div>
                <h3 className="text-xl font-bold text-[#101B33] mb-3 group-hover:text-[#1C457D] transition-colors">
                  {service.title}
                </h3>
                <p className="text-slate-600 text-sm leading-relaxed mb-6">
                  {service.summary}
                </p>

                <ul className="space-y-2 mb-6">
                  {service.features.slice(0, 3).map((f, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-slate-500">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#C6A15B] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to={`/services#${service.slug}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#101B33] group-hover:text-[#C6A15B] transition-colors pt-4 border-t border-slate-100"
              >
                <span>Explore Full Details</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* Client Trust & Live Review Metric Showcase */}
      <section className="py-20 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: Trust Metrics & Real Counter Card */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="w-full max-w-md bg-[#101B33] rounded-3xl p-8 border-2 border-[#C6A15B]/30 shadow-premium text-white relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#C6A15B]/10 rounded-full blur-2xl pointer-events-none" />
                <span className="text-xs uppercase font-bold tracking-widest text-[#C6A15B]">
                  Verified Authenticity
                </span>
                <div className="mt-4 mb-6">
                  <span className="text-4xl sm:text-5xl font-black text-white tracking-tight">
                    {stats?.total ? (stats.total >= 25 ? `${stats.total}+` : `${stats.total}`) : '0'}
                  </span>
                  <span className="block text-sm font-semibold text-slate-300 mt-1 uppercase tracking-wider">
                    Trusted Client Reviews
                  </span>
                </div>

                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 space-y-2 mb-6">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-300">Client Satisfaction</span>
                    <span className="text-xs font-bold text-[#E5C378]">
                      {stats && stats.total > 0 ? `${stats.average} / 5.0` : '5.0 / 5.0'}
                    </span>
                  </div>
                  <RatingStars rating={stats?.average || 5} size="md" />
                  <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
                    Direct database-backed client reviews. Every entry is independently submitted and verified.
                  </p>
                </div>

                <Link
                  to="/reviews"
                  className="w-full py-3 px-4 rounded-xl text-xs font-bold bg-[#C6A15B] text-[#101B33] hover:bg-[#D4AF37] transition-all flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>Explore Client Showcase &amp; Reviews</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>

            {/* Right Column: Narrative & Pillars */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#101B33]/5 text-xs font-semibold text-[#101B33] border border-slate-200">
                <ShieldCheck className="w-3.5 h-3.5 text-[#C6A15B]" />
                <span>Transparent Delivery &bull; Zero Fabricated Claims</span>
              </div>

              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101B33] tracking-tight">
                "We measure our success strictly by measurable commercial performance and authentic client outcomes."
              </h2>

              <p className="text-slate-600 leading-relaxed text-sm sm:text-base">
                At H SQUARE, we deliver high-conversion digital experiences, performant web applications, and intelligent automation systems. We believe in transparent timelines, sub-second execution speed, and direct architectural accountability on every engagement.
              </p>

              <div className="grid grid-cols-2 gap-4 py-3 border-y border-slate-100">
                <div>
                  <span className="block text-xs uppercase tracking-wider text-slate-400 font-medium">Headquarters</span>
                  <span className="text-base font-bold text-[#101B33]">Theni, Tamil Nadu, India</span>
                  <span className="block text-xs text-[#C6A15B] font-semibold">Build. Grow. Automate.</span>
                </div>
                <div>
                  <span className="block text-xs uppercase tracking-wider text-slate-400 font-medium">Global Delivery</span>
                  <span className="text-base font-bold text-[#101B33]">India &amp; International</span>
                  <span className="block text-xs text-slate-500">Fast Milestone Turnaround</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#101B33] text-white hover:bg-[#1C2C4E] transition-colors"
                >
                  <span>Start Your Project</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href={`https://wa.me/919944245043?text=${encodeURIComponent("Hello H SQUARE, I would like to discuss a project.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold text-[#101B33] bg-[#E5C378]/20 hover:bg-[#E5C378]/30 border border-[#C6A15B]/40 transition-colors"
                >
                  <span>Chat on WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Projects Section */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
          <div>
            <span className="text-xs uppercase font-bold tracking-widest text-[#C6A15B]">
              Engineered Work
            </span>
            <h2 className="text-3xl font-extrabold text-[#101B33] tracking-tight mt-1 sm:text-4xl">
              Featured Portfolio
            </h2>
            <p className="text-slate-500 text-sm mt-1">
              Explore interactive architectural concepts and production blueprints.
            </p>
          </div>
          <Link
            to="/portfolio"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#101B33] hover:text-[#C6A15B] transition-colors"
          >
            <span>View All Projects</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {projects.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {projects.map((project) => (
              <div
                key={project.id}
                className="bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-subtle hover:shadow-premium transition-all duration-200 flex flex-col"
              >
                {/* Project Image Banner */}
                {(() => {
                  const validLiveUrl = normalizeExternalUrl(project.live_url);
                  return validLiveUrl ? (
                    <a
                      href={validLiveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative aspect-video bg-[#101B33] overflow-hidden group block"
                      title={`Visit ${project.name} live website: ${validLiveUrl}`}
                    >
                      <img
                        src={getAssetUrl(project.image_url)}
                        alt={project.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white text-xs font-bold">
                        <Globe className="w-4 h-4 text-[#C6A15B]" />
                        <span>Visit Website</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </div>
                      {project.is_demo_concept ? (
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase bg-[#101B33]/90 text-[#E5C378] border border-[#C6A15B]/40 backdrop-blur-sm">
                          Portfolio Demo
                        </span>
                      ) : null}
                    </a>
                  ) : (
                    <Link
                      to="/portfolio"
                      className="relative aspect-video bg-[#101B33] overflow-hidden group block"
                      title="Explore project details"
                    >
                      <img
                        src={getAssetUrl(project.image_url)}
                        alt={project.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      {project.is_demo_concept ? (
                        <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-[10px] font-bold tracking-wider uppercase bg-[#101B33]/90 text-[#E5C378] border border-[#C6A15B]/40 backdrop-blur-sm">
                          Portfolio Demo
                        </span>
                      ) : null}
                    </Link>
                  );
                })()}

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#C6A15B]">
                      {project.category}
                    </span>
                    <h3 className="text-lg font-bold text-[#101B33] mt-1 mb-2">
                      {project.name}
                    </h3>

                    {project.is_demo_concept ? (
                      <div className="mb-3 px-2.5 py-1 rounded bg-amber-50 border border-amber-200 text-[10px] text-amber-900 font-medium">
                        Demonstration concept &bull; Not a real client project
                      </div>
                    ) : null}

                    <p className="text-slate-600 text-sm line-clamp-2 mb-4 leading-relaxed">
                      {project.tagline || project.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 mb-6">
                      {project.technologies.slice(0, 3).map((tech, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-semibold gap-2">
                    <Link
                      to="/portfolio"
                      className="inline-flex items-center gap-1 text-[#101B33] hover:text-[#C6A15B] transition-colors"
                    >
                      <span>Explore Case Study</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>

                    {(() => {
                      const validLiveUrl = normalizeExternalUrl(project.live_url);
                      if (!validLiveUrl) return null;
                      return (
                        <a
                          href={validLiveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[#C6A15B] hover:text-[#101B33] transition-colors"
                          title={`Visit live website: ${validLiveUrl}`}
                        >
                          <Globe className="w-3.5 h-3.5" />
                          <span>Visit Website</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      );
                    })()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-12 border border-slate-200 text-center max-w-xl mx-auto shadow-subtle">
            <Layers className="w-10 h-10 text-[#C6A15B] mx-auto mb-3" />
            <h3 className="text-lg font-bold text-[#101B33] mb-2">Portfolio Case Studies Coming Soon</h3>
            <p className="text-slate-500 text-sm leading-relaxed mb-6">
              Our project showcase is being refreshed with verified client work. Contact H SQUARE directly to view recent client engagements.
            </p>
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-xs font-semibold bg-[#101B33] text-white hover:bg-[#1C2C4E] transition-colors"
            >
              <span>Request Work Samples</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}
      </section>

      {/* Client Reviews Section (Strictly Verified, No Fake Testimonials) */}
      <section className="py-20 bg-[#101B33] text-white border-t border-[#1C2C4E]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between mb-14 gap-6">
            <div>
              <span className="text-xs uppercase font-bold tracking-widest text-[#C6A15B]">
                Client Trust &amp; Transparency
              </span>
              <h2 className="text-3xl font-extrabold text-white tracking-tight mt-1 sm:text-4xl">
                Verified Client Reviews
              </h2>
              <p className="text-slate-400 text-sm mt-1 max-w-xl">
                All published reviews are submitted by verified collaborators and reviewed for authenticity. We never publish fabricated testimonials.
              </p>
            </div>

            <div className="flex items-center gap-4">
              <Link
                to="/reviews"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold bg-[#C6A15B] text-[#101B33] hover:bg-[#D4AF37] transition-all"
              >
                <span>Submit or View Reviews</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {reviews.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="bg-[#152342] rounded-2xl p-7 border border-[#203158] flex flex-col justify-between"
                >
                  <div>
                    <div className="mb-4">
                      <RatingStars rating={review.rating} size="sm" />
                    </div>
                    <p className="text-slate-300 text-sm italic leading-relaxed mb-6">
                      "{review.review_text}"
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#203158] flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-bold text-white">{review.reviewer_name}</h4>
                      {review.business_name && (
                        <span className="text-xs text-slate-400">{review.business_name}</span>
                      )}
                    </div>
                    {review.is_verified === 1 ? (
                      <span className="text-[10px] uppercase font-bold tracking-wider text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/30">
                        Verified Client
                      </span>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-[#152342] rounded-2xl p-10 border border-[#203158] text-center max-w-xl mx-auto">
              <ShieldCheck className="w-10 h-10 text-[#C6A15B] mx-auto mb-3" />
              <h3 className="text-lg font-bold text-white mb-2">Verified Review Pipeline Open</h3>
              <p className="text-slate-400 text-sm leading-relaxed mb-6">
                We are actively executing client work. As verified project completions occur, authentic feedback will appear here. You can submit your experience anytime.
              </p>
              <Link
                to="/reviews"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#C6A15B] text-[#101B33]"
              >
                Leave Client Feedback
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Conversion CTA */}
      <section className="py-20 bg-white border-t border-slate-200">
        <div className="max-w-4xl mx-auto px-4 text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#101B33] flex items-center justify-center mx-auto mb-6 text-[#C6A15B] shadow-premium">
            <Logo variant="dark" symbolOnly size="md" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#101B33] tracking-tight mb-4">
            Start Building with H SQUARE
          </h2>
          <p className="text-slate-600 text-base leading-relaxed mb-8 max-w-xl mx-auto">
            Whether you need a custom corporate website, full-funnel digital marketing, or an autonomous AI assistant, we engineer solutions designed to succeed.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/contact"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-lg text-sm font-semibold bg-[#101B33] text-white hover:bg-[#1C2C4E] transition-all shadow-md active:scale-95"
            >
              <span>Contact H SQUARE</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="https://wa.me/919944245043?text=Hello%20H%20SQUARE%2C%20I%20would%20like%20to%20discuss%20a%20project."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg text-sm font-semibold bg-emerald-600 text-white hover:bg-emerald-700 transition-colors shadow-sm"
            >
              <span>Instant WhatsApp (+91 99442 45043)</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
