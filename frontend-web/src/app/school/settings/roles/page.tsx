'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Shield, Plus, Edit, Copy, Trash2, Eye, AlertTriangle, X } from 'lucide-react';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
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
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [roleToDelete, setRoleToDelete] = useState<Role | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const handleDeleteClick = (role: Role) => {
    setRoleToDelete(role);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!roleToDelete) return;

    setDeleting(true);
    try {
      await api.delete(`/api/school/roles/${roleToDelete.id}`);
      toast.success('Role deleted successfully');
      setShowDeleteModal(false);
      setRoleToDelete(null);
      fetchRoles();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete role');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading roles...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Roles & Permissions</h1>
              <p className="text-sm text-gray-600 mt-0.5">
                Manage user roles and their permissions
              </p>
            </div>
            <button
              onClick={() => router.push('/school/settings/roles/create')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
              style={{ backgroundColor: '#1E293B' }}
            >
              <Plus className="w-4 h-4" />
              Create Role
            </button>
          </div>

          {/* Roles Table */}
          {roles.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ backgroundColor: '#D0E76A' }}
              >
                <Shield className="w-8 h-8 text-gray-800" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Roles Yet</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Create your first role to manage user permissions
              </p>
              <button
                onClick={() => router.push('/school/settings/roles/create')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#1E293B' }}
              >
                <Plus className="w-4 h-4" />
                Create Your First Role
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Role
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Description
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Permissions
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {roles.map((role) => (
                      <tr
                        key={role.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div
                              className="p-2 rounded-lg flex-shrink-0"
                              style={{ backgroundColor: '#D0E76A' }}
                            >
                              <Shield className="w-4 h-4 text-gray-800" />
                            </div>
                            <div>
                              <p className="text-sm font-medium text-gray-900">{role.name}</p>
                              <div className="flex items-center gap-2 mt-0.5">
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
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-600 line-clamp-2 max-w-md">
                            {role.description || 'No description'}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-900">
                            {role.permission_count} permission{role.permission_count !== 1 ? 's' : ''}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className="inline-flex px-2 py-1 text-xs font-medium rounded"
                            style={{ backgroundColor: '#D0E76A', color: '#1F2937' }}
                          >
                            Active
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => router.push(`/school/settings/roles/${role.id}`)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors"
                              style={{ color: '#1E293B' }}
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </button>

                            {role.is_editable && (
                              <button
                                onClick={() => router.push(`/school/settings/roles/${role.id}/edit`)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors"
                                style={{ color: '#1E293B' }}
                                title="Edit Role"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                            )}

                            <button
                              onClick={() => handleDuplicate(role.id, role.name)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors"
                              style={{ color: '#1E293B' }}
                              title="Duplicate Role"
                            >
                              <Copy className="w-4 h-4" />
                            </button>

                            {!role.is_default && (
                              <button
                                onClick={() => handleDeleteClick(role)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-red-50 transition-colors text-red-600"
                                title="Delete Role"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </A4Container>

      {/* Delete Modal */}
      {showDeleteModal && roleToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !deleting && setShowDeleteModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-red-50 border-b border-red-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">Delete Role?</h2>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setShowDeleteModal(false)}
                disabled={deleting}
                className="p-1 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <p className="text-sm text-gray-700">
                You are about to delete the role <strong>{roleToDelete.name}</strong>. This action will:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 pl-2">
                <li>Remove this role from the system</li>
                <li>Affect all users currently assigned to this role</li>
                <li>Remove all associated permissions</li>
              </ul>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm font-semibold text-red-900">
                  This action cannot be undone. Are you sure you want to proceed?
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-red-600"
              >
                {deleting ? (
                  <>
                    <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="inline-block w-4 h-4 mr-2" />
                    Yes, Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}