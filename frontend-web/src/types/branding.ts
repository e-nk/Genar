export interface SchoolBranding {
  // Core brand colors (for sidebar gradient and main branding)
  primary_color: string;    // Top of sidebar gradient
  secondary_color: string;  // Bottom of sidebar gradient
  accent_color: string;     // Accents and highlights
  
  // Button colors
  button_primary_bg: string;
  button_primary_text: string;
  button_secondary_bg: string;
  button_secondary_text: string;
  
  // Text colors
  heading_color: string;
  subheading_color: string;
  body_text_color: string;
  
  // UI element colors
  card_header_bg: string;
  card_header_text: string;
  
  // Assets
  school_name?: string;
  school_logo_url?: string | null;
  school_favicon_url?: string | null;
}

export interface SchoolSettings extends SchoolBranding {
  id: number;
  branch?: number;
  school_logo: string | null;
  school_favicon: string | null;
  school_motto: string;
  school_vision: string;
  school_mission: string;
  school_website: string;
  school_email: string;
  school_phone: string;
  school_address: string;
  term_system: string;
  grading_system: string;
  academic_year_start_month: number;
  late_payment_penalty: string;
  early_payment_discount: string;
  sms_sender_name: string;
  email_from_address: string;
  notify_fee_due: boolean;
  notify_attendance: boolean;
  notify_discipline: boolean;
  require_2fa: boolean;
  allow_authenticator: boolean;
  updated_at?: string;
}

// Default branding values
export const DEFAULT_BRANDING: SchoolBranding = {
  primary_color: '#623CA7',      // Primary Purple (top gradient)
  secondary_color: '#4C1D95',    // Darker Purple (bottom gradient)
  accent_color: '#D0E76A',       // Lime Green
  button_primary_bg: '#623CA7',
  button_primary_text: '#FFFFFF',
  button_secondary_bg: '#F1F5F9',
  button_secondary_text: '#623CA7',
  heading_color: '#1E293B',
  subheading_color: '#475569',
  body_text_color: '#64748B',
  card_header_bg: '#D0E76A',
  card_header_text: '#1E293B',
};