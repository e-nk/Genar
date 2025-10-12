const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.eskolhub.com';

// Get tenant from hostname
const getTenant = (): string => {
  if (typeof window === 'undefined') return '';
  const hostname = window.location.hostname;
  // Extract subdomain (e.g., 'cgos' from 'cgos.eskolhub.com')
  const parts = hostname.split('.');
  return parts.length > 2 ? parts[0] : '';
};

export const api = {
  async get<T>(endpoint: string): Promise<T> {
    const token = sessionStorage.getItem('auth_token');
    const tenant = getTenant();

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'GET',
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.message || 'Request failed');
    }

    return response.json();
  },

  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    const token = sessionStorage.getItem('auth_token');
    const tenant = getTenant();

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers,
      body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.message || 'Request failed');
    }

    return response.json();
  },

  async patch<T>(endpoint: string, data?: unknown): Promise<T> {
    const token = sessionStorage.getItem('auth_token');
    const tenant = getTenant();

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'PATCH',
      headers,
      body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.message || 'Request failed');
    }

    return response.json();
  },

  async delete<T>(endpoint: string): Promise<T> {
    const token = sessionStorage.getItem('auth_token');
    const tenant = getTenant();

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'DELETE',
      headers,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(error.error || error.message || 'Request failed');
    }

    // DELETE might return empty response
    const text = await response.text();
    return text ? JSON.parse(text) : ({} as T);
  },
};