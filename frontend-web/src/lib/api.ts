const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.eskolhub.com';

// Get tenant from hostname
const getTenant = (): string | null => {
  if (typeof window === 'undefined') return null;
  const hostname = window.location.hostname;
  
  // Extract subdomain if on school domain
  if (hostname.includes('.eskolhub.com') && 
      hostname !== 'eskolhub.com' && 
      hostname !== 'www.eskolhub.com' &&
      hostname !== 'api.eskolhub.com') {
    return hostname.split('.')[0];
  }
  
  if (hostname.includes('.localhost') && hostname !== 'localhost') {
    return hostname.split('.')[0];
  }
  
  return null;
};

// Get auth token
const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('auth_token');
};

// Handle unauthorized responses
const handleUnauthorized = () => {
  // Don't redirect if already on login/portal page to prevent infinite loops
  if (typeof window !== 'undefined') {
    const currentPath = window.location.pathname;
    if (currentPath === '/school/portal' || currentPath === '/login') {
      // Just clear storage, don't redirect
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      localStorage.removeItem('school_context');
      localStorage.removeItem('active_branch');
      localStorage.removeItem('school_subdomain');
      return;
    }
  }

  localStorage.removeItem('auth_token');
  localStorage.removeItem('user');
  localStorage.removeItem('school_context');
  localStorage.removeItem('active_branch');
  localStorage.removeItem('school_subdomain');

  const tenant = getTenant();

  if (tenant) {
    window.location.href = '/school/portal';
  } else {
    window.location.href = '/login';
  }
};

// Ensure trailing slash for Django (but not for query parameters)
const ensureTrailingSlash = (endpoint: string): string => {
  // Check if endpoint has query parameters
  const hasQueryParams = endpoint.includes('?');
  
  if (hasQueryParams) {
    const [path, query] = endpoint.split('?');
    const normalizedPath = path.endsWith('/') ? path : `${path}/`;
    return `${normalizedPath}?${query}`;
  }
  
  return endpoint.endsWith('/') ? endpoint : `${endpoint}/`;
};

export const api = {
  async get<T>(endpoint: string, options?: { skipAuth?: boolean }): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenant();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    // Only add auth token if not explicitly skipped
    if (token && !options?.skipAuth) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    const response = await fetch(`${API_BASE_URL}${ensureTrailingSlash(endpoint)}`, {
      method: 'GET',
      credentials: 'include',
      headers,
      cache: 'no-store',  // Disable browser caching for API calls
    });

    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.detail || error.message || 'Request failed');
    }

    return response.json();
  },

  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenant();
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }
    
    if (tenant) {
      headers['X-Tenant'] = tenant;
    }
    
    const response = await fetch(`${API_BASE_URL}${ensureTrailingSlash(endpoint)}`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: data ? JSON.stringify(data) : undefined,
    });
    
    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.detail || error.message || 'Request failed');
    }
    
    return response.json();
  },

  async patch<T>(endpoint: string, data?: unknown): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenant();
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }
    
    if (tenant) {
      headers['X-Tenant'] = tenant;
    }
    
    const response = await fetch(`${API_BASE_URL}${ensureTrailingSlash(endpoint)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers,
      body: data ? JSON.stringify(data) : undefined,
    });
    
    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.detail || error.message || 'Request failed');
    }
    
    return response.json();
  },

  async delete<T>(endpoint: string): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenant();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    const response = await fetch(`${API_BASE_URL}${ensureTrailingSlash(endpoint)}`, {
      method: 'DELETE',
      credentials: 'include',
      headers,
    });

    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.detail || error.message || 'Request failed');
    }

    // DELETE might return empty response
    const text = await response.text();
    return text ? JSON.parse(text) : ({} as T);
  },

  async upload<T>(endpoint: string, formData: FormData): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenant();

    const headers: Record<string, string> = {};

    // DO NOT set Content-Type for FormData - browser will set it with boundary
    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    const response = await fetch(`${API_BASE_URL}${ensureTrailingSlash(endpoint)}`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: formData,
    });

    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.detail || error.message || 'Request failed');
    }

    return response.json();
  },
};