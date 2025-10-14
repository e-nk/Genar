'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Edit, Copy, Shield, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface Permission {
  id: number;
  codename: string;
  name: string;
  module: string;
}

interface Role {
  id: number;
  name: string;
  description: string;
  permission_count: number;
  is_default: boolean;
  is_editable: boolean;
  permissions: Permission[];
  created_at: string;
}

export default function RoleDetailPage() {
  const router = useRouter();
  const params = useParams();
  const roleId = params.id as string;

  const [role, setRole] = useState<Role | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchRole();
  }, [roleId]);

  const fetchRole = async () => {
    try {
      const data = await api.get<Role>(`/api/school/roles/${roleId}`);
      setRole(data);
    } catch (error) {
      toast.error('Failed to load role');
    } finally {
      setLoading(false);
    }
  };

  const handleDuplicate = async () => {
    if (!role) return;
    
    try {
      await api.post(`/api/school/roles/${role.id}/duplicate`, {});
      toast.success('Role duplicated successfully');
      router.push('/school/settings/roles');
    } catch (error: any) {
      toast.error(error.message || 'Failed to duplicate role');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading role...</p>
        </div>
      </div>
    );
  }

  if (!role) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Role not found</p>
        <Button onClick={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </div>
    );
  }

  // Group permissions by module
  const groupedPermissions = role.permissions.reduce((acc, permission) => {
    if (!acc[permission.module]) {
      acc[permission.module] = [];
    }
    acc[permission.module].push(permission);
    return acc;
  }, {} as Record<string, Permission[]>);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.push('/school/settings/roles')}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Roles
        </Button>

        <div className="flex items-start justify-between">
          <div className="flex items-center gap-4">
            <div className={`p-4 rounded-xl ${
              role.is_default ? 'bg-purple-100' : 'bg-blue-100'
            }`}>
              <Shield className={`w-8 h-8 ${
                role.is_default ? 'text-purple-600' : 'text-blue-600'
              }`} />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{role.name} Role</h1>
              <div className="flex gap-2">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  role.is_default
                    ? 'bg-gray-100 text-gray-700'
                    : 'bg-blue-100 text-blue-700'
                }`}>
                  {role.permission_count} permission{role.permission_count !== 1 ? 's' : ''}
                </span>
                {role.is_default && (
                  <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium">
                    Default
                  </span>
                )}
                {role.is_editable ? (
                  <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
                    Editable
                  </span>
                ) : (
                  <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
                    Cannot be modified
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            {role.is_editable && (
              <Button
                onClick={() => router.push(`/school/settings/roles/${role.id}/edit`)}
                className="bg-school-primary-blue hover:bg-school-primary-violet"
              >
                <Edit className="w-4 h-4 mr-2" />
                Update
              </Button>
            )}
            <Button onClick={handleDuplicate} variant="outline">
              <Copy className="w-4 h-4 mr-2" />
              Duplicate
            </Button>
          </div>
        </div>
      </div>

      {/* Description */}
      {role.description && (
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h2 className="text-lg font-bold text-gray-900 mb-2">Description</h2>
          <p className="text-gray-600">{role.description}</p>
        </div>
      )}

      {/* Permissions */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Permissions</h2>

        <div className="space-y-6">
          {Object.entries(groupedPermissions).map(([moduleName, modulePermissions]) => (
            <div key={moduleName} className="border border-gray-200 rounded-lg overflow-hidden">
              {/* Module Header */}
              <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex items-center gap-3">
                <Check className="w-5 h-5 text-green-600" />
                <span className="font-bold text-gray-900 text-lg">{moduleName}</span>
                <span className="text-sm text-gray-500">
                  ({modulePermissions.length} permission{modulePermissions.length !== 1 ? 's' : ''})
                </span>
              </div>

              {/* Permissions Grid */}
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {modulePermissions.map((permission) => (
                  <div
                    key={permission.id}
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg"
                  >
                    <Check className="w-4 h-4 text-green-600 flex-shrink-0" />
                    <span className="text-sm text-gray-700">{permission.name}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {role.permissions.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            <p>No permissions assigned to this role</p>
          </div>
        )}
      </div>
    </div>
  );
}