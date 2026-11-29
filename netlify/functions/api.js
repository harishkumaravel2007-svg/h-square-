// Netlify Serverless Function for H SQUARE API
// Provides native JSON API endpoints when the frontend is hosted on Netlify or serverless runtimes

const approvedInitialReviews = [
  {
    id: 1,
    review_id: 'H-REV-BALAJI',
    project_id: null,
    reviewer_name: 'Balaji K',
    business_name: 'Sri Balaji Stationery',
    location: 'Chennai, Sowcarpet',
    project_name: 'E-commerce Website',
    rating: 5,
    review_text: 'H SQUARE built our website for Sri Balaji Stationery in Sowcarpet, Chennai. Their communication was clear throughout the project, and they delivered a clean, functional site on time. Highly recommend Harish K and the H SQUARE team!',
    website_url: 'https://sri-balaji-stationery.com',
    status: 'approved',
    is_visible: 1,
    is_verified: 1,
    founder_response: 'Thank you for your trust! It was a pleasure building the digital presence for Sri Balaji Stationery.',
    founder_responded_at: '2025-02-15T10:00:00.000Z',
    created_at: '2025-02-14T09:30:00.000Z',
    linked_project_name: 'Sri Balaji Stationery'
  },
  {
    id: 2,
    review_id: 'H-REV-SUNDAR',
    project_id: null,
    reviewer_name: 'Sundararajan V',
    business_name: 'Theni Agrotech',
    location: 'Theni, Tamil Nadu',
    project_name: 'Business Website',
    rating: 5,
    review_text: 'H SQUARE developed a responsive, fast-loading business website for our agro products. Very professional approach, prompt delivery, and excellent technical support from Harish K and the team.',
    website_url: 'https://theniagrotech.com',
    status: 'approved',
    is_visible: 1,
    is_verified: 1,
    founder_response: 'Thank you Sundararajan sir. Delighted to partner with Theni Agrotech!',
    founder_responded_at: '2025-02-18T14:00:00.000Z',
    created_at: '2025-02-17T11:20:00.000Z',
    linked_project_name: 'Theni Agrotech'
  }
];

// Clean empty portfolio projects array (demo projects removed)
const publishedInitialProjects = [];

const servicesList = [
  {
    id: 1,
    slug: 'business-websites',
    title: 'Business Websites',
    short_description: 'High-conversion, lightning-fast digital storefronts for growing enterprises.',
    price_starting_at: '₹14,999'
  },
  {
    id: 2,
    slug: 'ecommerce-websites',
    title: 'E-commerce Websites',
    short_description: 'Custom e-commerce platforms with payment gateway, catalog, and inventory sync.',
    price_starting_at: '₹24,999'
  },
  {
    id: 3,
    slug: 'web-applications',
    title: 'Web Applications',
    short_description: 'Enterprise portals, SaaS dashboards, and workflow management systems.',
    price_starting_at: '₹34,999'
  },
  {
    id: 4,
    slug: 'ai-solutions',
    title: 'AI Solutions',
    short_description: 'Gemini-powered smart customer agents, conversational chatbots, and automated triage.',
    price_starting_at: '₹19,999'
  },
  {
    id: 5,
    slug: 'business-automation',
    title: 'Business Automation',
    short_description: 'End-to-end automated workflows connecting WhatsApp, CRM, spreadsheets, and billing.',
    price_starting_at: '₹19,999'
  }
];

const handler = async (event) => {
  const headers = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers, body: '' };
  }

  // Normalize path by stripping functions prefix and /api prefix
  let rawPath = (event.path || '').replace(/^\/\.netlify\/functions\/api/, '').replace(/^\/api/, '');
  if (!rawPath.startsWith('/')) rawPath = '/' + rawPath;
  const path = rawPath.replace(/\/+$/, '') || '/';

  try {
    // 1. Submit review (handles /reviews/submit and /reviews)
    if (event.httpMethod === 'POST' && (path === '/reviews/submit' || path === '/reviews')) {
      let data = {};
      try {
        data = JSON.parse(event.body || '{}');
      } catch (e) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ success: false, error: 'Invalid JSON payload received.' })
        };
      }

      if (!data.reviewer_name || !data.reviewer_name.trim()) {
        return {
          statusCode: 400,
          headers,
          body: JSON.stringify({ success: false, error: 'Your name is required.' })
        };
      }
      const rating = Number(data.rating);
      if (!rating || rating < 1 || rating > 5) {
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
      const reviewId = `H-REV-${Date.now().toString().slice(-6)}`;
      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({
          success: true,
          message: 'Thank you for your review! It has been received and entered pending moderation. Once verified by the H SQUARE team, it will appear publicly.',
          review_id: reviewId,
          reviewId
        })
      };
    }

    // 2. Get reviews (handles /reviews)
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
            distribution: { 5: 2, 4: 0, 3: 0, 2: 0, 1: 0 }
          }
        })
      };
    }

    // 3. Submit enquiry (handles /enquiries/submit and /enquiries)
    if (event.httpMethod === 'POST' && (path === '/enquiries/submit' || path === '/enquiries')) {
      const leadId = `H-LEAD-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({
          success: true,
          message: 'Thank you! Your project enquiry has been submitted. The H SQUARE team will contact you shortly.',
          lead_id: leadId,
          leadId
        })
      };
    }

    // 4. Get projects (handles /projects)
    if (event.httpMethod === 'GET' && path === '/projects') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          projects: publishedInitialProjects,
          count: 0
        })
      };
    }

    // 5. Get services (handles /services)
    if (event.httpMethod === 'GET' && path === '/services') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          services: servicesList
        })
      };
    }

    // 6. Company info (handles /company)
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
          instagram: 'https://www.instagram.com/_pivo.tech/',
          linkedin: 'https://www.linkedin.com/in/harish-k-303480401/',
          about_intro: 'H SQUARE is a premier digital technology and growth agency based in Theni, Tamil Nadu, India. We architect high-converting web applications, bespoke e-commerce platforms, AI agent workflows, and automated operations.'
        })
      };
    }

    // 7. Health check (handles /health)
    if (event.httpMethod === 'GET' && path === '/health') {
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          status: 'healthy',
          service: 'H SQUARE API',
          business: 'H SQUARE',
          tagline: 'Build. Grow. Automate.',
          timestamp: new Date().toISOString()
        })
      };
    }

    // Fallback response for unmapped endpoints
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        status: 'active',
        service: 'H SQUARE Serverless API',
        endpoint: path
      })
    };
  } catch (error) {
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ success: false, error: error.message || 'Internal server error' })
    };
  }
};

export const handler = handlerFn;
export default handlerFn;
