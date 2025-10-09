const getApiBase = () => {
  if (typeof window === 'undefined') return '';
  const hostname = window.location.hostname;
  
  // Platform domains → Railway direct
  if (
    hostname === 'eskolhub.com' ||
    hostname === 'www.eskolhub.com' ||
    hostname === 'localhost'
  ) {
    return 'https://e-skolhub-dev-production.up.railway.app';
  }
  
  // School subdomains on localhost → Railway
  if (hostname.includes('.localhost')) {
    return 'https://e-skolhub-dev-production.up.railway.app';
  }
  
  // School subdomains on production → Use the subdomain URL
  // This triggers tenant routing in backend
  if (hostname.includes('.eskolhub.com')) {
    return `https://${hostname}`;
  }
  
  // Fallback
  return 'https://e-skolhub-dev-production.up.railway.app';
};

const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem('auth_token');
};

const handleUnauthorized = () => {
  sessionStorage.removeItem('auth_token');
  sessionStorage.removeItem('user');
  sessionStorage.removeItem('school_context');
  
  // Redirect based on context
  const context = typeof window !== 'undefined' && window.location.hostname.includes('.eskolhub.com') ? 'school' : 'platform';
  
  if (context === 'school') {
    window.location.href = '/portal';
  } else {
    window.location.href = '/login';
  }
};

const ensureTrailingSlash = (endpoint: string) => {
  return endpoint.endsWith('/') ? endpoint : `${endpoint}/`;
};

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

export const api = {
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
      headers['X-Tenant'] = tenant; // Custom header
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