export type AppContext = 'platform' | 'school' | 'landing';

export const getAppContext = (): AppContext => {
  if (typeof window === 'undefined') return 'platform';

  const hostname = window.location.hostname;

  // Landing page domains
  if (hostname === 'genar.app' ||
      hostname === 'www.genar.app') {
    return 'landing';
  }

  // Platform admin domains
  if (hostname === 'admin.genar.app' ||
      hostname === 'admin.localhost' ||
      hostname === 'localhost' ||
      hostname.includes('vercel.app')) {
    return 'platform';
  }

  // School subdomains (.genar.app or .localhost)
  if (hostname.includes('.genar.app') ||
      hostname.includes('.localhost')) {
    return 'school';
  }

  return 'platform';
};

export const getSchoolSubdomain = (): string | null => {
  if (typeof window === 'undefined') return null;

  const hostname = window.location.hostname;

  if (getAppContext() === 'school') {
    // Extract subdomain from angaza.localhost or angaza.eskolhub.com
    return hostname.split('.')[0];
  }

  return null;
};

/**
 * Validates that the stored auth session matches the current subdomain.
 * Clears localStorage if there's a tenant mismatch to prevent
 * using auth tokens from one school on another school's subdomain.
 */
export const validateTenantIsolation = (): boolean => {
  if (typeof window === 'undefined') return false;

  const currentSubdomain = getSchoolSubdomain();
  if (!currentSubdomain) return false;

  const storedSubdomain = localStorage.getItem('school_subdomain');
  const authToken = localStorage.getItem('auth_token');

  // If there's an auth token but no stored subdomain, or subdomain mismatch
  if (authToken && storedSubdomain && storedSubdomain !== currentSubdomain) {
    console.warn(`Tenant mismatch detected: stored=${storedSubdomain}, current=${currentSubdomain}. Clearing session.`);
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user');
    localStorage.removeItem('school_context');
    localStorage.removeItem('active_branch');
    localStorage.removeItem('school_subdomain');
    return false;
  }

  // Store current subdomain for future validation
  if (authToken && !storedSubdomain) {
    localStorage.setItem('school_subdomain', currentSubdomain);
  }

  return true;
};