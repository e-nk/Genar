const API_BASE = 'https://e-skolhub-dev-production.up.railway.app';

export const api = {
  async get<T>(endpoint: string): Promise<T> {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      credentials: 'include'
    });
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      console.error('API Error:', error);
      throw new Error(error.error || 'Request failed');
    }
    
    return response.json();
  },

  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    console.log('API Request:', endpoint, data); // Debug log
    
    const response = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: data ? JSON.stringify(data) : undefined
    });
    
    console.log('API Response Status:', response.status); // Debug log
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Request failed' }));
      console.error('API Error:', error);
      throw new Error(error.error || 'Request failed');
    }
    
    const result = await response.json();
    console.log('API Response Data:', result); // Debug log
    return result;
  }
};