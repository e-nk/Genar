'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Plus, Edit, Copy, Trash2, Eye } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface Role {
  id: number;
  name: string;
  description: string;
  permission_count: number;
  is_default: boolean;
  is_editable: boolean;
  created_at: string;
}

export default function RolesPage() {
  const router = useRouter();
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  useEffect(() => {
    fetchRoles();
  }, []);

  const fetchRoles = async () => {
    try {
      const data = await api.get<{ roles: Role[] }>('/api/school/roles');
      setRoles(data.roles);
    } catch (error) {
      toast.error('Failed to load roles');
    } finally {
      setLoading(false);
    }
  };

  const handleDuplicate = async (roleId: number, roleName: string) => {
    try {
      await api.post(`/api/school/roles/${roleId}/duplicate`, {});
      toast.success(`Role "${roleName}" duplicated successfully`);
      fetchRoles();
    } catch (error: any) {
      toast.error(error.message || 'Failed to duplicate role');
    }
  };

  const handleDelete = async (roleId: number, roleName: string) => {
    if (!confirm(`Are you sure you want to delete "${roleName}"?`)) {
      return;
    }

    setDeletingId(roleId);
    try {
      await api.delete(`/api/school/roles/${roleId}`);
      toast.success('Role deleted successfully');
      fetchRoles();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete role');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading roles...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Roles & Permissions</h1>
          <p className="text-gray-600">Manage user roles and their permissions</p>
        </div>
        <Button
          onClick={() => router.push('/school/settings/roles/create')}
          className="bg-school-primary-blue hover:bg-school-primary-violet"
        >
          <Plus className="w-5 h-5 mr-2" />
          Create Role
        </Button>
      </div>

      {/* Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {roles.map((role) => (
          <div
            key={role.id}
            className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow"
          >
            {/* Header */}
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={`p-3 rounded-lg ${
                  role.is_default 
                    ? 'bg-purple-100' 
                    : 'bg-blue-100'
                }`}>
                  <Shield className={`w-6 h-6 ${
                    role.is_default 
                      ? 'text-purple-600' 
                      : 'text-blue-600'
                  }`} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900">{role.name}</h3>
                  <p className="text-sm text-gray-500">
                    {role.permission_count} permission{role.permission_count !== 1 ? 's' : ''}
                  </p>
                </div>
              </div>
            </div>

            {/* Description */}
            {role.description && (
              <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                {role.description}
              </p>
            )}

            {/* Badges */}
            <div className="flex gap-2 mb-4">
              {role.is_default && (
                <span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs font-medium rounded">
                  Default
                </span>
              )}
              {role.is_editable ? (
                <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded">
                  Editable
                </span>
              ) : (
                <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded">
                  Locked
                </span>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <Button
                onClick={() => router.push(`/school/settings/roles/${role.id}`)}
                variant="outline"
                size="sm"
                className="flex-1"
              >
                <Eye className="w-4 h-4 mr-2" />
                View
              </Button>

              {role.is_editable && (
                <Button
                  onClick={() => router.push(`/school/settings/roles/${role.id}/edit`)}
                  variant="outline"
                  size="sm"
                >
                  <Edit className="w-4 h-4" />
                </Button>
              )}

              <Button
                onClick={() => handleDuplicate(role.id, role.name)}
                variant="outline"
                size="sm"
              >
                <Copy className="w-4 h-4" />
              </Button>

              {!role.is_default && (
                <Button
                  onClick={() => handleDelete(role.id, role.name)}
                  variant="outline"
                  size="sm"
                  disabled={deletingId === role.id}
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  {deletingId === role.id ? (
                    <div className="w-4 h-4 border-2 border-red-600 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Trash2 className="w-4 h-4" />
                  )}
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {roles.length === 0 && (
        <div className="text-center py-12">
          <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-bold text-gray-900 mb-2">No Roles Yet</h3>
          <p className="text-gray-600 mb-6">Create your first role to get started</p>
          <Button
            onClick={() => router.push('/school/settings/roles/create')}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            <Plus className="w-5 h-5 mr-2" />
            Create Role
          </Button>
        </div>
      )}
    </div>
  );
}