import { api } from './api';

export interface SchoolLoginRequest {
  email: string;
  password: string;
}

export interface SchoolLoginResponse {
  success: boolean;
  token: string;
  user: {
    id: number;
    email: string;
    first_name: string;
    last_name: string;
    role: string;
  };
  branch: {
    id: number;
    name: string;
    code: string;
    is_main: boolean;
  } | null;
}

export interface SchoolDashboardStats {
  role: string;
  branch: any;
  stats?: {
    total_students: number;
    total_teachers: number;
    total_classes: number;
  };
  children?: Array<any>; // For parent role
}

export const schoolService = {
  login: async (credentials: SchoolLoginRequest): Promise<SchoolLoginResponse> => {
    return api.post<SchoolLoginResponse>('/api/school/auth/login/', credentials);
  },
  
  logout: async (): Promise<void> => {
    await api.post('/api/school/auth/logout/');
    sessionStorage.removeItem('auth_token');
  },
  
  getProfile: async (): Promise<any> => {
    return api.get('/api/school/auth/profile/');
  },
  
  getDashboard: async (): Promise<SchoolDashboardStats> => {
    return api.get('/api/school/dashboard/');
  }
};