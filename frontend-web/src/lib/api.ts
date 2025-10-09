// Dynamically determine the API base URL
const getApiBase = () => {
  if (typeof window === 'undefined') return '';
  const hostname = window.location.hostname;
  
  // Platform-level domains → Railway
  if (
    hostname === 'eskolhub.com' ||
    hostname === 'www.eskolhub.com' ||
    hostname === 'localhost'
  ) {
    return 'https://e-skolhub-dev-production.up.railway.app';
  }
  
  // School subdomains on localhost → Railway (for testing)
  if (hostname.includes('.localhost')) {
    return 'https://e-skolhub-dev-production.up.railway.app';
  }
  
  // School subdomains on production → STILL USE RAILWAY! ✅
  // Frontend is on Vercel, but API is always on Railway
  return 'https://e-skolhub-dev-production.up.railway.app';
};

const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  return sessionStorage.getItem('auth_token');
};

const handleUnauthorized = () => {
  sessionStorage.removeItem('auth_token');
  sessionStorage.removeItem('user');
  window.location.href = '/login';
};

const ensureTrailingSlash = (endpoint: string) => {
  return endpoint.endsWith('/') ? endpoint : `${endpoint}/`;
};

export const api = {
  async get<T>(endpoint: string): Promise<T> {
    const token = getAuthToken();
    const base = getApiBase();

    const response = await fetch(`${base}${ensureTrailingSlash(endpoint)}`, {
      headers: token ? { 'Authorization': `Token ${token}` } : {}
    });

    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || 'Request failed');
    }

    return response.json();
  },

  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    const token = getAuthToken();
    const base = getApiBase();

    const response = await fetch(`${base}${ensureTrailingSlash(endpoint)}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Token ${token}` } : {})
      },
      body: data ? JSON.stringify(data) : undefined
    });

    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || 'Request failed');
    }

    return response.json();
  }
};