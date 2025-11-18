export type AppContext = 'platform' | 'school';

export const getAppContext = (): AppContext => {
  if (typeof window === 'undefined') return 'platform';
  
  const hostname = window.location.hostname;
  
  // Platform domains
  if (hostname === 'eskolhub.com' || 
      hostname === 'www.eskolhub.com' || 
      hostname === 'localhost' ||
      hostname.includes('vercel.app')) {
    return 'platform';
  }
  
  // School subdomains (.eskolhub.com or .localhost)
  if (hostname.includes('.eskolhub.com') || 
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
 * Clears sessionStorage if there's a tenant mismatch to prevent
 * using auth tokens from one school on another school's subdomain.
 */
export const validateTenantIsolation = (): boolean => {
  if (typeof window === 'undefined') return false;

  const currentSubdomain = getSchoolSubdomain();
  if (!currentSubdomain) return false;

  const storedSubdomain = sessionStorage.getItem('school_subdomain');
  const authToken = sessionStorage.getItem('auth_token');

  // If there's an auth token but no stored subdomain, or subdomain mismatch
  if (authToken && storedSubdomain && storedSubdomain !== currentSubdomain) {
    console.warn(`Tenant mismatch detected: stored=${storedSubdomain}, current=${currentSubdomain}. Clearing session.`);
    sessionStorage.clear();
    return false;
  }

  // Store current subdomain for future validation
  if (authToken && !storedSubdomain) {
    sessionStorage.setItem('school_subdomain', currentSubdomain);
  }

  return true;
};