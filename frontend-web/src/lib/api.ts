const API_BASE = 'https://e-skolhub-dev-production.up.railway.app';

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
    
    const response = await fetch(`${API_BASE}${ensureTrailingSlash(endpoint)}`, {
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
    
    const response = await fetch(`${API_BASE}${ensureTrailingSlash(endpoint)}`, {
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