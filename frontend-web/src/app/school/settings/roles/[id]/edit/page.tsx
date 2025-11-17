'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import { toast } from 'sonner';

interface Permission {
  id: number;
  codename: string;
  name: string;
  module: string;
}

interface GroupedPermissions {
  [module: string]: Permission[];
}

interface Role {
  id: number;
  name: string;
  description: string;
  permissions: Permission[];
  is_editable: boolean;
}

export default function EditRolePage() {
  const router = useRouter();
  const params = useParams();
  const roleId = params.id as string;

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [allPermissions, setAllPermissions] = useState<GroupedPermissions>({});
  const [selectedPermissions, setSelectedPermissions] = useState<Set<number>>(new Set());
  const [expandedModules, setExpandedModules] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchData();
  }, [roleId]);

  const fetchData = async () => {
    try {
      // Fetch role details and all permissions in parallel
      const [roleData, permissionsData] = await Promise.all([
        api.get<Role>(`/api/school/roles/${roleId}`),
        api.get<{ permissions: GroupedPermissions }>('/api/school/roles/permissions')
      ]);

      if (!roleData.is_editable) {
        toast.error('This role cannot be edited');
        router.push('/school/settings/roles');
        return;
      }

      setName(roleData.name);
      setDescription(roleData.description || '');
      setAllPermissions(permissionsData.permissions);
      setSelectedPermissions(new Set(roleData.permissions.map(p => p.id)));

      // Find "academics" module or default to first module
      const moduleNames = Object.keys(permissionsData.permissions);
      const academicsModule = moduleNames.find(name => name.toLowerCase() === 'academics');
      const defaultModule = academicsModule || moduleNames[0];

      if (defaultModule) {
        setExpandedModules(new Set([defaultModule]));
      }
    } catch (error) {
      toast.error('Failed to load role');
      router.push('/school/settings/roles');
    } finally {
      setLoading(false);
    }
  };

  const toggleModule = (moduleName: string) => {
    const newExpanded = new Set(expandedModules);
    if (newExpanded.has(moduleName)) {
      newExpanded.delete(moduleName);
    } else {
      newExpanded.add(moduleName);
    }
    setExpandedModules(newExpanded);
  };

  const togglePermission = (permissionId: number) => {
    const newSelected = new Set(selectedPermissions);
    if (newSelected.has(permissionId)) {
      newSelected.delete(permissionId);
    } else {
      newSelected.add(permissionId);
    }
    setSelectedPermissions(newSelected);
  };

  const toggleModulePermissions = (moduleName: string) => {
    const modulePermissions = allPermissions[moduleName];
    const allSelected = modulePermissions.every(p => selectedPermissions.has(p.id));

    const newSelected = new Set(selectedPermissions);

    if (allSelected) {
      modulePermissions.forEach(p => newSelected.delete(p.id));
    } else {
      modulePermissions.forEach(p => newSelected.add(p.id));
    }

    setSelectedPermissions(newSelected);
  };

  const isModuleFullySelected = (moduleName: string) => {
    const modulePermissions = allPermissions[moduleName];
    return modulePermissions.every(p => selectedPermissions.has(p.id));
  };

  const isModulePartiallySelected = (moduleName: string) => {
    const modulePermissions = allPermissions[moduleName];
    const selectedInModule = modulePermissions.filter(p => selectedPermissions.has(p.id));
    return selectedInModule.length > 0 && selectedInModule.length < modulePermissions.length;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast.error('Please enter a role name');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        description: description.trim(),
        permission_ids: Array.from(selectedPermissions)
      };

      await api.patch(`/api/school/roles/${roleId}`, payload);
      toast.success('Role updated successfully');
      router.push(`/school/settings/roles/${roleId}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update role');
    } finally {
      setSaving(false);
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

  return (
    <A4Container>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Edit Role</h1>
            <p className="text-sm text-gray-600 mt-0.5">
              Update role permissions and details
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Information */}
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <h2 className="text-sm font-semibold text-gray-900 mb-4">Basic Information</h2>

            <div className="space-y-3">
              <div>
                <label htmlFor="name" className="block text-xs font-medium text-gray-700 mb-1">
                  Role Name *
                </label>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Teacher, Accountant, Librarian"
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="description" className="block text-xs font-medium text-gray-700 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what this role is for..."
                  rows={3}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
                />
              </div>
            </div>
          </div>

          {/* Permissions */}
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-gray-900">Permissions</h2>
                <p className="text-xs text-gray-600 mt-0.5">
                  {selectedPermissions.size} / {Object.values(allPermissions).flat().length} permissions selected
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {Object.entries(allPermissions).map(([moduleName, modulePermissions]) => {
                const isExpanded = expandedModules.has(moduleName);
                const selectedCount = modulePermissions.filter(p => selectedPermissions.has(p.id)).length;

                return (
                  <div key={moduleName} className="border border-gray-200 rounded-lg overflow-hidden">
                    {/* Module Header - Clickable */}
                    <div
                      className="px-4 py-2.5 flex items-center justify-between cursor-pointer hover:bg-opacity-90 transition-colors"
                      style={{ backgroundColor: '#D0E76A' }}
                      onClick={() => toggleModule(moduleName)}
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div className="relative" onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isModuleFullySelected(moduleName)}
                            onChange={() => toggleModulePermissions(moduleName)}
                            className="w-4 h-4 rounded border-gray-300 cursor-pointer"
                          />
                          {isModulePartiallySelected(moduleName) && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                              <div className="w-2 h-2 bg-gray-800 rounded-sm" />
                            </div>
                          )}
                        </div>
                        <span className="font-semibold text-gray-900 text-sm">{moduleName}</span>
                        <span className="text-xs text-gray-600">
                          ({selectedCount}/{modulePermissions.length})
                        </span>
                      </div>
                      <button
                        type="button"
                        className="p-1 hover:bg-lime-200 rounded transition-colors"
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4 text-gray-800" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-gray-800" />
                        )}
                      </button>
                    </div>

                    {/* Permissions Grid - Collapsible */}
                    {isExpanded && (
                      <div className="p-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 bg-white">
                        {modulePermissions.map((permission) => (
                          <label
                            key={permission.id}
                            className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={selectedPermissions.has(permission.id)}
                              onChange={() => togglePermission(permission.id)}
                              className="w-4 h-4 rounded border-gray-300"
                            />
                            <span className="text-xs text-gray-700">{permission.name}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => router.back()}
              disabled={saving}
              className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !name.trim()}
              className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              style={{ backgroundColor: '#1E293B' }}
            >
              {saving ? (
                <>
                  <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Updating...
                </>
              ) : (
                'Update Role'
              )}
            </button>
          </div>
        </form>
      </div>
    </A4Container>
  );
}