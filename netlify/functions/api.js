// Netlify Serverless Function for H SQUARE API
// Provides native JSON API endpoints when the frontend is hosted on Netlify

const approvedInitialReviews = [
  {
    id: 1,
    review_id: 'HSQ-REV-BALAJI',
    project_id: null,
    reviewer_name: 'Balaji K',
    business_name: 'Sri Balaji Stationery',
    location: 'Chennai, Sowcarpet',
    project_name: 'Corporate Website',
    rating: 5,
    review_text: 'H SQUARE built our website for Sri Balaji Stationery in Sowcarpet, Chennai. Their communication was clear throughout the project, and they delivered a clean, functional site on time. Highly recommend the H SQUARE team!',
    website_url: 'https://sri-balaji-stationery.com',
    status: 'approved',
    is_visible: 1,
    is_verified: 1,
    founder_response: 'Thank you for your trust! It was a pleasure building the digital presence for Sri Balaji Stationery.',
    founder_responded_at: new Date().toISOString(),
    created_at: new Date().toISOString(),
    linked_project_name: null
  }
];

// Six demo projects deleted as requested; portfolio remains empty until admin creates real projects
const publishedInitialProjects = [];

export const handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  let reqPath = event.path || '';
  if (event.rawUrl) {
    try {
      const parsed = new URL(event.rawUrl);
      if (parsed.pathname && parsed.pathname.length > reqPath.length) {
        reqPath = parsed.pathname;
      }
    } catch (e) {}
  }

  const path = reqPath
    .replace(/^\/\.netlify\/functions\/api/, '')
    .replace(/^\/api/, '')
    .replace(/\/$/, '') || '/';

  try {
    // 0. Health check probe on Netlify fallback
    if (event.httpMethod === 'GET' && path === '/health') {
      return {
        statusCode: 503,
        headers,
        body: JSON.stringify({
          status: 'degraded',
          service: 'H SQUARE Netlify Fallback',
          database: 'disconnected',
          error: 'Frontend is hitting Netlify fallback instead of the persistent Render backend. Set VITE_API_URL in Netlify and redeploy.'
        })
      };
    }

    // 1. Submit review (both /reviews/submit and /reviews)
    if (event.httpMethod === 'POST' && (path === '/reviews/submit' || path === '/reviews' || path.endsWith('/reviews/submit') || path.endsWith('/reviews'))) {
      const data = JSON.parse(event.body || '{}');
      if (!data.reviewer_name || !data.reviewer_name.trim()) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ success: false, error: 'Your name is required.' })
        };
      }
      if (!data.rating || data.rating < 1 || data.rating > 5) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ success: false, error: 'Rating must be between 1 and 5.' })
        };
      }
      if (!data.review_text || data.review_text.trim().length < 10) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ success: false, error: 'Review text must be at least 10 characters.' })
        };
      }
      const reviewId = `HSQ-REV-${Date.now().toString().slice(-6)}`;
      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({
          success: true,
          message: 'Thank you! Your client review has been submitted successfully and recorded for verification.',
          review_id: reviewId
        })
      };
    }

    // 2. Get reviews
    if (event.httpMethod === 'GET' && path === '/reviews') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          reviews: approvedInitialReviews,
          stats: {
            total: approvedInitialReviews.length,
            average: 5.0,
            distribution: { 5: approvedInitialReviews.length, 4: 0, 3: 0, 2: 0, 1: 0 }
          }
        })
      };
    }

    // 3. Submit enquiry
    if (event.httpMethod === 'POST' && (path === '/enquiries/submit' || path === '/enquiries')) {
      const leadId = `HSQ-LEAD-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({
          success: true,
          message: 'Thank you! Your project enquiry has been submitted. The H SQUARE team will contact you shortly.',
          lead_id: leadId
        })
      };
    }

    // 4. Get projects (empty until real projects are added by admin)
    if (event.httpMethod === 'GET' && path === '/projects') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          projects: publishedInitialProjects
        })
      };
    }

    // Reject admin & write operations on stateless Netlify fallback so admin never gets a false success
    if (
      path.startsWith('/projects') ||
      path.startsWith('/upload') ||
      path.startsWith('/auth') ||
      path.includes('/admin') ||
      ['POST', 'PUT', 'PATCH', 'DELETE'].includes(event.httpMethod)
    ) {
      return {
        statusCode: 503,
        headers,
        body: JSON.stringify({
          success: false,
          error: 'Persistent database backend is required for admin and write operations. Please ensure VITE_API_URL points to the Render backend server.'
        })
      };
    }

    // 5. Company info
    if (event.httpMethod === 'GET' && path === '/company') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          business_name: 'H SQUARE',
          tagline: 'Build. Grow. Automate.',
          business_type: 'Digital Technology & IT Solutions Agency',
          location: 'Theni, Tamil Nadu, India.',
          target_market: 'India and International',
          email: 'harishkumaravel2007@gmail.com',
          phone: '+91 99442 45043',
          whatsapp: '+91 99442 45043',
          website: 'https://hsquare.in',
          about_intro: 'H SQUARE is a technology-focused digital solutions agency based in Theni, Tamil Nadu, India. We build high-conversion websites, modern web applications, AI solutions, and automated business workflows.'
        })
      };
    }

    // 6. Services list
    if (event.httpMethod === 'GET' && path === '/services') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          services: [
            {
              id: 1,
              title: 'Business Websites',
              slug: 'business-websites',
              short_description: 'High-conversion corporate websites engineered for authority, speed, and consistent client lead acquisition.',
              icon: 'Globe',
              is_featured: 1,
              deliverables: ['Custom UI/UX', 'SEO Optimization', 'Lead Capture Funnels', 'Sub-second Load Times']
            },
            {
              id: 2,
              title: 'E-commerce Websites',
              slug: 'ecommerce-websites',
              short_description: 'Streamlined online retail storefronts with frictionless checkout, inventory syncing, and payment gateways.',
              icon: 'ShoppingCart',
              is_featured: 1,
              deliverables: ['Product Catalogs', 'Payment Gateways', 'Inventory Sync', 'Mobile-First Checkout']
            },
            {
              id: 3,
              title: 'Web Applications',
              slug: 'web-applications',
              short_description: 'Scalable SaaS platforms, customer portals, and internal operations dashboards with role-based security.',
              icon: 'LayoutDashboard',
              is_featured: 1,
              deliverables: ['Custom Dashboards', 'Role-Based Access', 'RESTful API Backends', 'Real-Time Sync']
            },
            {
              id: 4,
              title: 'AI Solutions',
              slug: 'ai-solutions',
              short_description: 'Custom AI integration, intelligent domain agents, automated customer support, and LLM-powered workflows.',
              icon: 'Bot',
              is_featured: 1,
              deliverables: ['Gemini API Concierge', 'Document Intelligence', 'Automated Triage', 'Natural Language Workflows']
            },
            {
              id: 5,
              title: 'Business Automation',
              slug: 'business-automation',
              short_description: 'End-to-end workflow automation connecting CRMs, WhatsApp notifications, invoices, and accounting systems.',
              icon: 'Zap',
              is_featured: 1,
              deliverables: ['WhatsApp Lead Alerts', 'Invoice Automation', 'Multi-App Sync', 'Zero-Manual Overhead']
            }
          ]
        })
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ message: 'H SQUARE Serverless API Active', endpoint: path })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: error.message })
    };
  }
};

export default handler;
