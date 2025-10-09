const getTenantHeader = () => {
  if (typeof window === 'undefined') return null;
  const hostname = window.location.hostname;
  
  // Extract subdomain if on school domain
  if (hostname.includes('.eskolhub.com') && 
      hostname !== 'eskolhub.com' && 
      hostname !== 'www.eskolhub.com') {
    return hostname.split('.')[0]; // "angaza" from "angaza.eskolhub.com"
  }
  
  if (hostname.includes('.localhost') && hostname !== 'localhost') {
    return hostname.split('.')[0]; // "angaza" from "angaza.localhost"
  }
  
  return null;
};

const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem('auth_token');
};

const handleUnauthorized = () => {
  sessionStorage.removeItem('auth_token');
  sessionStorage.removeItem('user');
  sessionStorage.removeItem('school_context');
  
  const tenant = getTenantHeader();
  
  if (tenant) {
    window.location.href = '/portal';
  } else {
    window.location.href = '/login';
  }
};

const ensureTrailingSlash = (endpoint: string) => {
  return endpoint.endsWith('/') ? endpoint : `${endpoint}/`;
};

export const api = {
  async get<T>(endpoint: string): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenantHeader();
    
    const headers: Record<string, string> = {};
    
    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }
    
    if (tenant) {
      headers['X-Tenant'] = tenant;
    }
    
    const response = await fetch(`https://e-skolhub-dev-production.up.railway.app${ensureTrailingSlash(endpoint)}`, {
      credentials: 'include',
      headers
    });
    
    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.detail || 'Request failed');
    }
    
    return response.json();
  },
  
  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenantHeader();
    
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }
    
    if (tenant) {
      headers['X-Tenant'] = tenant;
    }
    
    const response = await fetch(`https://e-skolhub-dev-production.up.railway.app${ensureTrailingSlash(endpoint)}`, {
      method: 'POST',
      credentials: 'include',
      headers,
      body: data ? JSON.stringify(data) : undefined
    });
    
    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.detail || 'Request failed');
    }
    
    return response.json();
  }
};