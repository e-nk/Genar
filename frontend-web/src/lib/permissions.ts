import { useEffect, useState } from 'react';
import { api } from './api';

interface PermissionsData {
  permissions: string[];
  is_super_admin: boolean;
}

let cachedPermissions: string[] | null = null;
let isSuperAdmin = false;

export function usePermissions() {
  const [permissions, setPermissions] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPermissions();
  }, []);

  const fetchPermissions = async () => {
    // Use cached if available
    if (cachedPermissions !== null) {
      setPermissions(cachedPermissions);
      setLoading(false);
      return;
    }

    try {
      const data = await api.get<PermissionsData>('/api/school/roles/my-permissions');
      cachedPermissions = data.permissions;
      isSuperAdmin = data.is_super_admin;
      setPermissions(data.permissions);
    } catch (error) {
      console.error('Failed to load permissions:', error);
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  };

  const hasPermission = (permission: string): boolean => {
    // Super admin has all permissions
    if (isSuperAdmin) return true;
    return permissions.includes(permission);
  };

  const hasAnyPermission = (permissionList: string[]): boolean => {
    if (isSuperAdmin) return true;
    return permissionList.some(perm => permissions.includes(perm));
  };

  const hasAllPermissions = (permissionList: string[]): boolean => {
    if (isSuperAdmin) return true;
    return permissionList.every(perm => permissions.includes(perm));
  };

  return {
    permissions,
    loading,
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    isSuperAdmin
  };
}

// Non-hook version for use outside components
export async function checkPermission(permission: string): Promise<boolean> {
  if (cachedPermissions === null) {
    try {
      const data = await api.get<PermissionsData>('/api/school/roles/my-permissions');
      cachedPermissions = data.permissions;
      isSuperAdmin = data.is_super_admin;
    } catch (error) {
      return false;
    }
  }

  if (isSuperAdmin) return true;
  return cachedPermissions.includes(permission);
}

// Clear cache on logout
export function clearPermissionsCache() {
  cachedPermissions = null;
  isSuperAdmin = false;
}