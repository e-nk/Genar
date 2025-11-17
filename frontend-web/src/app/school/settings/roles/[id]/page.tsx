'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Edit, Copy, Shield, Check, ThumbsUp, CheckCircle2 } from 'lucide-react';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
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
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading role...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  if (!role) {
    return (
      <A4Container>
        <div className="text-center py-12">
          <p className="text-gray-600">Role not found</p>
          <button
            onClick={() => router.back()}
            className="mt-4 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
            style={{ backgroundColor: '#1E293B' }}
          >
            Go Back
          </button>
        </div>
      </A4Container>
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
    <A4Container>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{role.name}</h1>
            <p className="text-sm text-gray-600 mt-0.5">
              Role details and permissions
            </p>
          </div>
          <div className="flex items-center gap-2">
            {role.is_editable && (
              <button
                onClick={() => router.push(`/school/settings/roles/${role.id}/edit`)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#1E293B' }}
              >
                <Edit className="w-4 h-4" />
                Update
              </button>
            )}
            <button
              onClick={handleDuplicate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-colors"
            >
              <Copy className="w-4 h-4" />
              Duplicate
            </button>
          </div>
        </div>

        {/* Content Grid - 3 columns */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left side - Role Details */}
          <div className="space-y-4">
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Role Details</h3>
              <div className="space-y-4">
                {/* Name */}
                <div>
                  <p className="text-xs text-gray-500 mb-1">Role Name</p>
                  <p className="text-sm font-medium text-gray-900">{role.name}</p>
                </div>

                {/* Description */}
                <div>
                  <p className="text-xs text-gray-500 mb-1">Description</p>
                  <p className="text-sm text-gray-900">
                    {role.description || 'No description provided'}
                  </p>
                </div>

                {/* Permissions Count */}
                <div>
                  <p className="text-xs text-gray-500 mb-1">Total Permissions</p>
                  <p className="text-sm font-medium text-gray-900">
                    {role.permission_count} permission{role.permission_count !== 1 ? 's' : ''}
                  </p>
                </div>

                {/* Status Badges */}
                <div>
                  <p className="text-xs text-gray-500 mb-1">Status</p>
                  <div className="flex flex-wrap gap-2">
                    {role.is_default && (
                      <span className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs font-medium rounded">
                        Default
                      </span>
                    )}
                    {role.is_editable ? (
                      <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-medium rounded">
                        Editable
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-red-100 text-red-700 text-xs font-medium rounded">
                        Locked
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Activity */}
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-3">Activity</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="p-2 rounded-full flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
                    <ThumbsUp className="w-4 h-4 text-gray-800" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">
                      Created {new Date(role.created_at).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}, {new Date(role.created_at).toLocaleTimeString('en-US', {
                        hour: 'numeric',
                        minute: '2-digit',
                        hour12: true
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Center/Right - Permissions (spans 2 columns) */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border border-gray-200 p-4">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Permissions</h3>

              {role.permissions.length === 0 ? (
                <div className="text-center py-12">
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-3"
                    style={{ backgroundColor: '#D0E76A' }}
                  >
                    <Shield className="w-6 h-6 text-gray-800" />
                  </div>
                  <p className="text-sm text-gray-500">No permissions assigned to this role</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {Object.entries(groupedPermissions).map(([moduleName, modulePermissions]) => (
                    <div key={moduleName} className="border border-gray-200 rounded-lg overflow-hidden">
                      {/* Module Header */}
                      <div
                        className="px-4 py-2.5 flex items-center gap-3"
                        style={{ backgroundColor: '#D0E76A' }}
                      >
                        <Check className="w-4 h-4 text-gray-800" />
                        <span className="font-semibold text-gray-900 text-sm">{moduleName}</span>
                        <span className="text-xs text-gray-600">
                          ({modulePermissions.length} permission{modulePermissions.length !== 1 ? 's' : ''})
                        </span>
                      </div>

                      {/* Permissions Grid */}
                      <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                        {modulePermissions.map((permission) => (
                          <div
                            key={permission.id}
                            className="flex items-center gap-2 p-2 bg-gray-50 rounded-lg"
                          >
                            <Check className="w-3.5 h-3.5 text-green-600 flex-shrink-0" />
                            <span className="text-xs text-gray-700">{permission.name}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </A4Container>
  );
}