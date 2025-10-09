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