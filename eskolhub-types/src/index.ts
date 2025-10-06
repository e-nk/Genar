// Auto-generated TypeScript types from Django backend
// Do not edit manually - run: python manage.py generate_types

// ==================== Auth Types ====================

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  temp_token: string;
  method: 'email' | 'authenticator';
}

export interface VerifyOTPRequest {
  temp_token: string;
  code: string;
}

export interface VerifyOTPResponse {
  success: boolean;
  user: {
    email: string;
    first_name: string;
    last_name: string;
  };
}

export interface SuperAdminUser {
  id: number;
  email: string;
  first_name: string;
  last_name: string;
  phone: string;
  otp_enabled: boolean;
  use_authenticator: boolean;
  last_login: string | null;
  created_at: string;
}

// ==================== Organization Types ====================

export interface Organization {
  id: number;
  name: string;
  code: string;
  subdomain: string;
  is_group: boolean;
  plan: 'trial' | 'starter' | 'professional' | 'enterprise';
  status: 'trial' | 'active' | 'suspended' | 'cancelled';
  trial_end_date: string | null;
  billing_cycle: string;
  next_billing_date: string | null;
  max_students: number;
  max_staff: number;
  storage_limit_gb: number;
  sasa_pay_merchant_id: string;
  created_at: string;
  updated_at: string;
  is_active: boolean;
}

export interface CreateSchoolRequest {
  name: string;
  code: string;
  subdomain: string;
  is_group?: boolean;
  is_multi_branch?: boolean;
  plan?: 'trial' | 'starter' | 'professional' | 'enterprise';
  max_students?: number;
  max_staff?: number;
  storage_limit_gb?: number;
  admin_email: string;
  admin_password: string;
  admin_first_name?: string;
  admin_last_name?: string;
}

export interface CreateSchoolResponse {
  success: boolean;
  message: string;
  school: {
    id: number;
    name: string;
    code: string;
    subdomain: string;
    domain: string;
    schema_name: string;
  };
}

// ==================== Dashboard Types ====================

export interface DashboardStats {
  schools: {
    total: number;
    active: number;
    trial: number;
    suspended: number;
    new_this_month: number;
  };
  revenue: {
    current_month: number;
    last_month: number;
    growth_percentage: number;
    currency: string;
  };
  plan_distribution: Array<{
    plan: string;
    count: number;
  }>;
  recent_activity: Array<{
    id: number;
    name: string;
    action: string;
    timestamp: string;
    status: string;
  }>;
  from_cache: boolean;
}

export interface SchoolListResponse {
  count: number;
  schools: Organization[];
}

// ==================== WebSocket Types ====================

export interface WebSocketMessage {
  type: 'connection' | 'dashboard_update' | 'school_created';
  message?: string;
  data?: any;
}

export interface SchoolCreatedEvent {
  type: 'school_created';
  data: {
    id: number;
    name: string;
    code: string;
    subdomain: string;
    created_at: string;
  };
}

export interface DashboardUpdateEvent {
  type: 'dashboard_update';
  data: {
    action: string;
    school_id: number;
    message: string;
  };
}

// ==================== API Client Types ====================

export interface APIError {
  error: string;
  detail?: string;
}

export type APIResponse<T> = T | APIError;
