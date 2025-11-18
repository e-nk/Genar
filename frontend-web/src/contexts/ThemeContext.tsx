'use client';

import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { api } from '@/lib/api';
import { SchoolBranding, DEFAULT_BRANDING } from '@/types/branding';
import { validateTenantIsolation } from '@/lib/context';

interface ThemeContextType {
  branding: SchoolBranding;
  loading: boolean;
  refreshBranding: () => Promise<void>;
}

const ThemeContext = createContext<ThemeContextType>({
  branding: DEFAULT_BRANDING,
  loading: true,
  refreshBranding: async () => {},
});

interface ThemeProviderProps {
  children: ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const [branding, setBranding] = useState<SchoolBranding>(DEFAULT_BRANDING);
  const [loading, setLoading] = useState(true);

  const fetchBranding = async () => {
    try {
      // IMPORTANT: Validate tenant isolation first to prevent cross-subdomain branding issues
      // This clears session if subdomain mismatch is detected
      validateTenantIsolation();

      // Try to get from cache first
      const cached = sessionStorage.getItem('school_branding');
      if (cached) {
        const cachedData = JSON.parse(cached);
        // Check if cache is less than 5 minutes old
        if (Date.now() - cachedData.timestamp < 5 * 60 * 1000) {
          setBranding(cachedData.branding);
          setLoading(false);
          return;
        }
      }

      // Fetch fresh data
      const data = await api.get<SchoolBranding>('/api/school/branding');
      setBranding(data);

      // Cache the result
      sessionStorage.setItem('school_branding', JSON.stringify({
        branding: data,
        timestamp: Date.now(),
      }));

      // Apply CSS variables to document root
      applyCSSVariables(data);

    } catch (error) {
      console.error('Failed to fetch branding:', error);
      // Use defaults on error
      setBranding(DEFAULT_BRANDING);
      applyCSSVariables(DEFAULT_BRANDING);
    } finally {
      setLoading(false);
    }
  };

  const refreshBranding = async () => {
    // Clear cache
    sessionStorage.removeItem('school_branding');
    setLoading(true);
    await fetchBranding();
  };

  const applyCSSVariables = (brandingData: SchoolBranding) => {
    const root = document.documentElement;
    
    // Apply all branding colors as CSS variables
    root.style.setProperty('--brand-primary', brandingData.primary_color);
    root.style.setProperty('--brand-secondary', brandingData.secondary_color);
    root.style.setProperty('--brand-accent', brandingData.accent_color);
    
    root.style.setProperty('--btn-primary-bg', brandingData.button_primary_bg);
    root.style.setProperty('--btn-primary-text', brandingData.button_primary_text);
    root.style.setProperty('--btn-secondary-bg', brandingData.button_secondary_bg);
    root.style.setProperty('--btn-secondary-text', brandingData.button_secondary_text);
    
    root.style.setProperty('--heading-color', brandingData.heading_color);
    root.style.setProperty('--subheading-color', brandingData.subheading_color);
    root.style.setProperty('--body-text-color', brandingData.body_text_color);
    
    root.style.setProperty('--card-header-bg', brandingData.card_header_bg);
    root.style.setProperty('--card-header-text', brandingData.card_header_text);
    
    root.style.setProperty('--sidebar-bg', brandingData.sidebar_bg);
    root.style.setProperty('--sidebar-active-bg', brandingData.sidebar_active_bg);
    root.style.setProperty('--sidebar-active-text', brandingData.sidebar_active_text);
    root.style.setProperty('--sidebar-inactive-text', brandingData.sidebar_inactive_text);  // NEW
    root.style.setProperty('--sidebar-hover-bg', brandingData.sidebar_hover_bg);            // NEW
    root.style.setProperty('--sidebar-border', brandingData.sidebar_border);                // NEW
  };
  useEffect(() => {
    fetchBranding();
  }, []);

  return (
    <ThemeContext.Provider value={{ branding, loading, refreshBranding }}>
      {children}
    </ThemeContext.Provider>
  );
}

// Custom hook to use theme
export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}