import {
  CompanyInfo,
  FounderInfo,
  Service,
  Skill,
  Project,
  Achievement,
  Review,
  ReviewStats,
  Enquiry,
  AdminUser
} from '../types';

const BACKEND_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') || '';
const API_BASE = `${BACKEND_BASE}/api`;

export function getAssetUrl(path?: string): string {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  if (path.startsWith('/uploads')) {
    return BACKEND_BASE ? `${BACKEND_BASE}${path}` : path;
  }
  return path;
}

function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem('pivo_admin_token');
  const headers: HeadersInit = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function parseResponse<T = any>(res: Response, fallbackMessage = 'Request failed'): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  
  if (!contentType.includes('application/json')) {
    const text = await res.text().catch(() => '');
    if (text.includes('<!DOCTYPE') || text.includes('<html') || text.includes('<head')) {
      throw new Error(
        'Backend API is not reachable (received HTML). Please verify your backend server is deployed and VITE_API_URL is configured.'
      );
    }
    throw new Error(text || `${fallbackMessage} (Status ${res.status})`);
  }

  let data: any;
  try {
    data = await res.json();
  } catch (err) {
    throw new Error('Received invalid JSON from server.');
  }

  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('pivo_admin_token');
    }
    throw new Error(data?.error || `${fallbackMessage} (Status ${res.status})`);
  }

  return data as T;
}

export const api = {
  // Company Info
  getCompany: async (): Promise<CompanyInfo> => {
    const res = await fetch(`${API_BASE}/company`);
    return parseResponse<CompanyInfo>(res, 'Failed to fetch company information');
  },
  updateCompany: async (data: Partial<CompanyInfo>): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/company`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return parseResponse<{ message: string }>(res, 'Failed to update company information');
  },

  // Founder Info
  getFounder: async (): Promise<FounderInfo> => {
    const res = await fetch(`${API_BASE}/founder`);
    return parseResponse<FounderInfo>(res, 'Failed to fetch founder profile');
  },
  updateFounder: async (data: Partial<FounderInfo>): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/founder`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return parseResponse<{ message: string }>(res, 'Failed to update founder profile');
  },

  // Services
  getServices: async (): Promise<{ services: Service[] }> => {
    const res = await fetch(`${API_BASE}/services`);
    return parseResponse<{ services: Service[] }>(res, 'Failed to fetch services');
  },
  getAllServicesAdmin: async (): Promise<{ services: Service[] }> => {
    const res = await fetch(`${API_BASE}/services/all`, {
      headers: getAuthHeaders()
    });
    return parseResponse<{ services: Service[] }>(res, 'Failed to fetch all services');
  },
  createService: async (service: Partial<Service>): Promise<{ message: string; id: number }> => {
    const res = await fetch(`${API_BASE}/services`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(service)
    });
    return parseResponse<{ message: string; id: number }>(res, 'Failed to create service');
  },
  updateService: async (id: number, service: Partial<Service>): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/services/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(service)
    });
    return parseResponse<{ message: string }>(res, 'Failed to update service');
  },
  deleteService: async (id: number): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/services/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return parseResponse<{ message: string }>(res, 'Failed to delete service');
  },

  // Skills
  getSkills: async (): Promise<{ skills: Skill[] }> => {
    const res = await fetch(`${API_BASE}/skills`);
    return parseResponse<{ skills: Skill[] }>(res, 'Failed to fetch skills');
  },
  getAllSkillsAdmin: async (): Promise<{ skills: Skill[] }> => {
    const res = await fetch(`${API_BASE}/skills/all`, {
      headers: getAuthHeaders()
    });
    return parseResponse<{ skills: Skill[] }>(res, 'Failed to fetch skills');
  },
  createSkill: async (skill: Partial<Skill>): Promise<{ message: string; id: number }> => {
    const res = await fetch(`${API_BASE}/skills`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(skill)
    });
    return parseResponse<{ message: string; id: number }>(res, 'Failed to create skill');
  },
  updateSkill: async (id: number, skill: Partial<Skill>): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/skills/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(skill)
    });
    return parseResponse<{ message: string }>(res, 'Failed to update skill');
  },
  deleteSkill: async (id: number): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/skills/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return parseResponse<{ message: string }>(res, 'Failed to delete skill');
  },

  // Projects
  getProjects: async (category?: string, q?: string): Promise<{ projects: Project[] }> => {
    const params = new URLSearchParams();
    if (category && category !== 'All') params.set('category', category);
    if (q) params.set('q', q);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`${API_BASE}/projects${qs}`);
    return parseResponse<{ projects: Project[] }>(res, 'Failed to fetch projects');
  },
  getAllProjectsAdmin: async (params?: {
    category?: string;
    status?: string;
    q?: string;
  }): Promise<{
    projects: Project[];
    summary: { total: number; published: number; drafts: number; featured: number };
  }> => {
    const query = new URLSearchParams();
    if (params?.category && params.category !== 'All') query.set('category', params.category);
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.q) query.set('q', params.q);
    const qs = query.toString() ? `?${query.toString()}` : '';
    const res = await fetch(`${API_BASE}/projects/admin/all${qs}`, {
      headers: getAuthHeaders()
    });
    return parseResponse(res, 'Failed to fetch all projects');
  },
  getProject: async (idOrSlug: string | number): Promise<{ project: Project }> => {
    const res = await fetch(`${API_BASE}/projects/${idOrSlug}`);
    return parseResponse<{ project: Project }>(res, 'Failed to fetch project details');
  },
  createProject: async (project: Partial<Project>): Promise<{ message: string; id: number; project: Project }> => {
    const res = await fetch(`${API_BASE}/projects`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(project)
    });
    const data = await parseResponse<{ message: string; id: number; project: Project }>(res, 'Failed to create project');
    if (!data || (!data.id && !data.project?.id)) {
      throw new Error((data as any)?.error || data?.message || 'Database failed to save portfolio project.');
    }
    return data;
  },
  updateProject: async (id: number, project: Partial<Project>): Promise<{ message: string; project: Project }> => {
    const res = await fetch(`${API_BASE}/projects/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(project)
    });
    const data = await parseResponse<{ message: string; id?: number; project: Project }>(res, 'Failed to update project');
    if (!data || (!data.project && !data.id)) {
      throw new Error((data as any)?.error || data?.message || 'Database failed to update portfolio project.');
    }
    return data;
  },
  toggleProjectPublish: async (
    id: number,
    is_published?: boolean
  ): Promise<{ message: string; is_published: number; status: string }> => {
    const res = await fetch(`${API_BASE}/projects/${id}/publish`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ is_published })
    });
    return parseResponse<{ message: string; is_published: number; status: string }>(res, 'Failed to toggle project publish state');
  },
  toggleProjectFeatured: async (
    id: number,
    is_featured?: boolean
  ): Promise<{ message: string; is_featured: number }> => {
    const res = await fetch(`${API_BASE}/projects/${id}/featured`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ is_featured })
    });
    return parseResponse<{ message: string; is_featured: number }>(res, 'Failed to toggle project featured state');
  },
  deleteProject: async (id: number): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/projects/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return parseResponse<{ message: string }>(res, 'Failed to delete project');
  },

  // Achievements
  getAchievements: async (): Promise<{ achievements: Achievement[] }> => {
    const res = await fetch(`${API_BASE}/achievements`);
    return parseResponse<{ achievements: Achievement[] }>(res, 'Failed to fetch achievements');
  },
  createAchievement: async (achievement: Partial<Achievement>): Promise<{ message: string; id: number }> => {
    const res = await fetch(`${API_BASE}/achievements`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(achievement)
    });
    return parseResponse<{ message: string; id: number }>(res, 'Failed to create achievement');
  },
  updateAchievement: async (id: number, achievement: Partial<Achievement>): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/achievements/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(achievement)
    });
    return parseResponse<{ message: string }>(res, 'Failed to update achievement');
  },
  deleteAchievement: async (id: number): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/achievements/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return parseResponse<{ message: string }>(res, 'Failed to delete achievement');
  },

  // Reviews & Client Showcase
  getReviews: async (): Promise<{ reviews: Review[]; stats: ReviewStats }> => {
    const res = await fetch(`${API_BASE}/reviews`);
    return parseResponse<{ reviews: Review[]; stats: ReviewStats }>(res, 'Failed to fetch reviews');
  },
  submitReview: async (reviewData: {
    reviewer_name: string;
    business_name?: string;
    location?: string;
    project_name?: string;
    project_description?: string;
    website_url?: string;
    rating: number;
    review_text: string;
    honeypot?: string;
    captcha_answer?: number;
    captcha_expected?: number;
    project_id?: number | null;
  }): Promise<{ message: string; review_id?: string }> => {
    if (!reviewData.reviewer_name?.trim()) {
      throw new Error('Your full name is required.');
    }
    if (!reviewData.rating || reviewData.rating < 1 || reviewData.rating > 5) {
      throw new Error('Please select a star rating between 1 and 5.');
    }
    if (!reviewData.review_text?.trim() || reviewData.review_text.trim().length < 10) {
      throw new Error('Please write a genuine review with at least 10 characters.');
    }

    // Try posting to primary /api/reviews/submit endpoint
    const res = await fetch(`${API_BASE}/reviews/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reviewData)
    });

    if (res.status === 404) {
      const altRes = await fetch(`${API_BASE}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(reviewData)
      });
      const altData = await parseResponse<{ message: string; review_id?: string; id?: number }>(
        altRes,
        'Failed to submit client review'
      );
      return {
        message: altData.message || 'Thank you! Your client review has been submitted successfully and recorded for verification.',
        review_id: altData.review_id || (altData.id ? String(altData.id) : undefined)
      };
    }

    const data = await parseResponse<{ message: string; review_id?: string; id?: number }>(
      res,
      'Failed to submit client review'
    );
    return {
      message: data.message || 'Thank you! Your client review has been submitted successfully and recorded for verification.',
      review_id: data.review_id || (data.id ? String(data.id) : undefined)
    };
  },
  getAdminReviews: async (params?: {
    status?: string;
    project_id?: number | string;
    q?: string;
  }): Promise<{
    reviews: Review[];
    summary: { total: number; pending: number; approved: number; rejected: number; average: number };
  }> => {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.project_id && params.project_id !== 'all') query.set('project_id', String(params.project_id));
    if (params?.q) query.set('q', params.q);
    const qs = query.toString() ? `?${query.toString()}` : '';

    const res = await fetch(`${API_BASE}/reviews/admin/all${qs}`, {
      headers: getAuthHeaders()
    });
    const data = await parseResponse<any>(res, 'Failed to fetch reviews for admin');
    return {
      reviews: Array.isArray(data?.reviews) ? data.reviews : [],
      summary: data?.summary || { total: 0, pending: 0, approved: 0, rejected: 0, average: 5.0 }
    };
  },
  adminAddClientReview: async (reviewData: Partial<Review>): Promise<{ message: string; review: Review }> => {
    const res = await fetch(`${API_BASE}/reviews/admin/add`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(reviewData)
    });
    const data = await parseResponse<{ message: string; review: Review }>(res, 'Failed to add client review');
    if (!data?.review?.id) {
      throw new Error((data as any)?.error || 'Database failed to confirm saved client review ID.');
    }
    return data;
  },
  adminUpdateClientReview: async (id: number, reviewData: Partial<Review>): Promise<{ message: string; review: Review }> => {
    const res = await fetch(`${API_BASE}/reviews/admin/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(reviewData)
    });
    const data = await parseResponse<{ message: string; review: Review }>(res, 'Failed to update client review');
    if (!data?.review?.id) {
      throw new Error((data as any)?.error || 'Database failed to confirm updated client review.');
    }
    return data;
  },
  linkReviewToProject: async (
    reviewId: number,
    projectId: number | null
  ): Promise<{ message: string; review: Review }> => {
    const res = await fetch(`${API_BASE}/reviews/admin/${reviewId}/link-project`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ project_id: projectId })
    });
    return parseResponse<{ message: string; review: Review }>(res, 'Failed to link review to project');
  },
  updateReviewStatus: async (
    id: number,
    status?: 'pending' | 'approved' | 'rejected',
    is_verified?: boolean,
    is_visible?: boolean
  ): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/reviews/admin/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status, is_verified, is_visible })
    });
    return parseResponse<{ message: string }>(res, 'Failed to update review status');
  },
  adminSetFounderResponse: async (id: number, founder_response: string | null): Promise<{ message: string; founder_response: string | null; founder_responded_at: string | null }> => {
    const res = await fetch(`${API_BASE}/reviews/admin/${id}/founder-response`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ founder_response })
    });
    return parseResponse<{ message: string; founder_response: string | null; founder_responded_at: string | null }>(res, 'Failed to update founder response');
  },
  deleteReview: async (id: number): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/reviews/admin/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return parseResponse<{ message: string }>(res, 'Failed to delete review');
  },

  // Enquiries
  submitEnquiry: async (enquiryData: {
    full_name: string;
    email: string;
    phone: string;
    business_name?: string;
    city?: string;
    country?: string;
    preferred_contact?: 'whatsapp' | 'phone' | 'email';
    service_required: string;
    project_budget?: string;
    message: string;
    honeypot?: string;
    captcha_answer?: number;
    captcha_expected?: number;
  }): Promise<{ message: string; enquiryId?: number; lead_id?: string; success?: boolean }> => {
    const res = await fetch(`${API_BASE}/enquiries/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(enquiryData)
    });
    const data = await parseResponse<{ message: string; enquiryId?: number; id?: number; lead_id?: string }>(
      res,
      'Failed to submit project enquiry'
    );
    return {
      success: true,
      message: data.message || 'Thank you! Your project enquiry has been submitted. The H SQUARE team will contact you shortly.',
      enquiryId: data.enquiryId || data.id,
      lead_id: data.lead_id
    };
  },
  getAdminEnquiries: async (params?: {
    status?: string;
    service?: string;
    q?: string;
  }): Promise<{
    enquiries: Enquiry[];
    summary: {
      total: number;
      new: number;
      contacted?: number;
      in_discussion: number;
      proposal_sent?: number;
      converted?: number;
      not_interested?: number;
      closed: number;
    };
  }> => {
    const query = new URLSearchParams();
    if (params?.status && params.status !== 'all') query.set('status', params.status);
    if (params?.service && params.service !== 'all') query.set('service', params.service);
    if (params?.q) query.set('q', params.q);
    const qs = query.toString() ? `?${query.toString()}` : '';

    const res = await fetch(`${API_BASE}/enquiries/admin/all${qs}`, {
      headers: getAuthHeaders()
    });
    return parseResponse(res, 'Failed to fetch enquiries');
  },
  exportEnquiriesCsv: async (): Promise<Blob> => {
    const res = await fetch(`${API_BASE}/enquiries/admin/export`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to export leads as CSV');
    return res.blob();
  },
  updateEnquiryStatus: async (
    id: number,
    data: {
      status?: 'new' | 'contacted' | 'discussion' | 'in_discussion' | 'proposal_sent' | 'converted' | 'not_interested' | 'closed';
      notes?: string;
      preferred_contact?: 'whatsapp' | 'phone' | 'email';
    }
  ): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/enquiries/admin/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return parseResponse<{ message: string }>(res, 'Failed to update enquiry');
  },
  deleteEnquiry: async (id: number): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/enquiries/admin/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return parseResponse<{ message: string }>(res, 'Failed to delete enquiry');
  },

  // Settings
  getSettings: async (): Promise<{ settings: Record<string, string> }> => {
    const res = await fetch(`${API_BASE}/settings`);
    return parseResponse<{ settings: Record<string, string> }>(res, 'Failed to fetch website settings');
  },
  updateSettings: async (settings: Record<string, string>): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/settings`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(settings)
    });
    return parseResponse<{ message: string }>(res, 'Failed to update website settings');
  },

  // File Upload
  uploadFile: async (file: File): Promise<{ url: string; filename: string }> => {
    const formData = new FormData();
    formData.append('file', file);

    const token = localStorage.getItem('pivo_admin_token');
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      headers,
      body: formData
    });

    return parseResponse<{ url: string; filename: string }>(res, 'Failed to upload file');
  },
  uploadMultipleFiles: async (files: File[]): Promise<{ files: Array<{ url: string; filename: string }> }> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    const token = localStorage.getItem('pivo_admin_token');
    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}/upload/multiple`, {
      method: 'POST',
      headers,
      body: formData
    });

    return parseResponse<{ files: Array<{ url: string; filename: string }> }>(res, 'Failed to upload files');
  },
  deleteUploadedFile: async (filenameOrUrl: string): Promise<{ message: string }> => {
    const cleanName = filenameOrUrl.split('?')[0].split('/').pop() || filenameOrUrl;
    const res = await fetch(`${API_BASE}/upload/${encodeURIComponent(cleanName)}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return parseResponse<{ message: string }>(res, 'Failed to delete file');
  },

  // Auth & Security
  getSetupStatus: async (): Promise<{ isSetup: boolean }> => {
    const res = await fetch(`${API_BASE}/auth/setup-status`);
    return parseResponse<{ isSetup: boolean }>(res, 'Failed to check setup status');
  },
  setupAdmin: async (adminData: { username: string; password: string; email: string }): Promise<{ token: string; user: AdminUser; message: string }> => {
    const res = await fetch(`${API_BASE}/auth/setup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(adminData)
    });
    return parseResponse<{ token: string; user: AdminUser; message: string }>(res, 'Failed to complete setup');
  },
  login: async (username: string, password: string): Promise<{ token: string; user: AdminUser }> => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    return parseResponse<{ token: string; user: AdminUser }>(res, 'Login failed');
  },
  getCurrentUser: async (): Promise<{ user: AdminUser }> => {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders()
    });
    return parseResponse<{ user: AdminUser }>(res, 'Session expired');
  },
  changePassword: async (currentPassword: string, newPassword: string): Promise<{ message: string }> => {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ currentPassword, newPassword })
    });
    return parseResponse<{ message: string }>(res, 'Failed to change password');
  }
};
