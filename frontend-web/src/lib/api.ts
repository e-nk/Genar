const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'https://api.genar.app';

/**
 * Extract a human-readable error message from DRF error responses.
 * DRF can return errors in various formats:
 * - { "error": "message" }
 * - { "detail": "message" }
 * - { "message": "message" }
 * - { "field_name": ["error1", "error2"] }
 * - { "non_field_errors": ["error1"] }
 * - { "field_name": { "nested": ["error"] } }
 */
const extractErrorMessage = (errorData: unknown): string => {
  if (!errorData || typeof errorData !== 'object') {
    return 'Request failed';
  }

  const error = errorData as Record<string, unknown>;

  // Check for common error keys first
  if (typeof error.error === 'string') return error.error;
  if (typeof error.detail === 'string') return error.detail;
  if (typeof error.message === 'string') return error.message;

  // Handle non_field_errors
  if (Array.isArray(error.non_field_errors)) {
    return error.non_field_errors.join('. ');
  }

  // Handle field-specific errors (DRF validation errors)
  const fieldErrors: string[] = [];
  for (const [key, value] of Object.entries(error)) {
    if (key === 'error' || key === 'detail' || key === 'message') continue;

    if (Array.isArray(value)) {
      // Field errors as array: { "field": ["error1", "error2"] }
      const fieldName = key.replace(/_/g, ' ');
      const errors = value.map(e => typeof e === 'string' ? e : JSON.stringify(e)).join(', ');
      fieldErrors.push(`${fieldName}: ${errors}`);
    } else if (typeof value === 'string') {
      // Field error as string: { "field": "error" }
      const fieldName = key.replace(/_/g, ' ');
      fieldErrors.push(`${fieldName}: ${value}`);
    } else if (typeof value === 'object' && value !== null) {
      // Nested errors: { "field": { "nested": ["error"] } }
      const nestedMessage = extractErrorMessage(value);
      if (nestedMessage !== 'Request failed') {
        const fieldName = key.replace(/_/g, ' ');
        fieldErrors.push(`${fieldName}: ${nestedMessage}`);
      }
    }
  }

  if (fieldErrors.length > 0) {
    return fieldErrors.join('. ');
  }

  return 'Request failed';
};

// Get tenant from hostname
const getTenant = (): string | null => {
  if (typeof window === 'undefined') return null;
  const hostname = window.location.hostname;
  
  // Extract subdomain if on school domain
  if (hostname.includes('.genar.app') &&
      hostname !== 'genar.app' &&
      hostname !== 'www.genar.app' &&
      hostname !== 'api.genar.app') {
    return hostname.split('.')[0];
  }
  
  if (hostname.includes('.localhost') && hostname !== 'localhost') {
    return hostname.split('.')[0];
  }
  
  return null;
};

// Get auth token - check sessionStorage first (platform admin), then localStorage (school users)
const getAuthToken = (): string | null => {
  if (typeof window === 'undefined') return null;
  // Platform admin uses sessionStorage, school users use localStorage
  return sessionStorage.getItem('auth_token') || localStorage.getItem('auth_token');
};

// Get active branch ID for multi-branch isolation
const getActiveBranchId = (): string | null => {
  if (typeof window === 'undefined') return null;
  const branchData = localStorage.getItem('active_branch');
  if (branchData) {
    try {
      const branch = JSON.parse(branchData);
      return branch.id?.toString() || null;
    } catch {
      return null;
    }
  }
  return null;
};

// Handle unauthorized responses
const handleUnauthorized = () => {
  // Don't redirect if already on login/portal page to prevent infinite loops
  if (typeof window !== 'undefined') {
    const currentPath = window.location.pathname;
    if (currentPath === '/school/portal' || currentPath === '/login') {
      // Just clear storage, don't redirect
      // Clear both sessionStorage (platform admin) and localStorage (school users)
      sessionStorage.removeItem('auth_token');
      sessionStorage.removeItem('user');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('user');
      localStorage.removeItem('school_context');
      localStorage.removeItem('active_branch');
      localStorage.removeItem('school_subdomain');
      return;
    }
  }

  // Clear both sessionStorage (platform admin) and localStorage (school users)
  sessionStorage.removeItem('auth_token');
  sessionStorage.removeItem('user');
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
    const branchId = getActiveBranchId();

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

    // Add branch context for multi-branch isolation
    if (branchId) {
      headers['X-Branch'] = branchId;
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
      const errorData = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(extractErrorMessage(errorData));
    }

    return response.json();
  },

  async post<T>(endpoint: string, data?: unknown): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenant();
    const branchId = getActiveBranchId();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    // Add branch context for multi-branch isolation
    if (branchId) {
      headers['X-Branch'] = branchId;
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
      const errorData = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(extractErrorMessage(errorData));
    }

    return response.json();
  },

  async patch<T>(endpoint: string, data?: unknown): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenant();
    const branchId = getActiveBranchId();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    // Add branch context for multi-branch isolation
    if (branchId) {
      headers['X-Branch'] = branchId;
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
      const errorData = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(extractErrorMessage(errorData));
    }

    return response.json();
  },

  async delete<T>(endpoint: string): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenant();
    const branchId = getActiveBranchId();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    // Add branch context for multi-branch isolation
    if (branchId) {
      headers['X-Branch'] = branchId;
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
      const errorData = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(extractErrorMessage(errorData));
    }

    // DELETE might return empty response
    const text = await response.text();
    return text ? JSON.parse(text) : ({} as T);
  },

  async upload<T>(endpoint: string, formData: FormData): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenant();
    const branchId = getActiveBranchId();

    const headers: Record<string, string> = {};

    // DO NOT set Content-Type for FormData - browser will set it with boundary
    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    // Add branch context for multi-branch isolation
    if (branchId) {
      headers['X-Branch'] = branchId;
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
      const errorData = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(extractErrorMessage(errorData));
    }

    return response.json();
  },

  async uploadPatch<T>(endpoint: string, formData: FormData): Promise<T> {
    const token = getAuthToken();
    const tenant = getTenant();
    const branchId = getActiveBranchId();

    const headers: Record<string, string> = {};

    // DO NOT set Content-Type for FormData - browser will set it with boundary
    if (token) {
      headers['Authorization'] = `Token ${token}`;
    }

    if (tenant) {
      headers['X-Tenant'] = tenant;
    }

    // Add branch context for multi-branch isolation
    if (branchId) {
      headers['X-Branch'] = branchId;
    }

    const response = await fetch(`${API_BASE_URL}${ensureTrailingSlash(endpoint)}`, {
      method: 'PATCH',
      credentials: 'include',
      headers,
      body: formData,
    });

    if (response.status === 401) {
      handleUnauthorized();
      throw new Error('Unauthorized');
    }

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: 'Request failed' }));
      throw new Error(extractErrorMessage(errorData));
    }

    return response.json();
  },
};