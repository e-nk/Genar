'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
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
    } catch (error) {
      toast.error('Failed to load role');
      router.push('/school/settings/roles');
    } finally {
      setLoading(false);
    }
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

  const toggleModule = (moduleName: string) => {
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading role...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
				<Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Edit Role</h1>
        <p className="text-gray-600">Update role permissions and details</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Basic Information</h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Role Name *</Label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Teacher, Accountant, Librarian"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <Label htmlFor="description">Description (Optional)</Label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what this role is for..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Permissions */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-bold text-gray-900">Permissions</h2>
              <p className="text-sm text-gray-600 mt-1">
                {selectedPermissions.size} / {Object.values(allPermissions).flat().length} permissions selected
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {Object.entries(allPermissions).map(([moduleName, modulePermissions]) => (
              <div key={moduleName} className="border border-gray-200 rounded-lg overflow-hidden">
                {/* Module Header */}
                <div className="bg-gray-50 px-4 py-3 border-b border-gray-200">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <div className="relative">
                      <input
                        type="checkbox"
                        checked={isModuleFullySelected(moduleName)}
                        onChange={() => toggleModule(moduleName)}
                        className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      {isModulePartiallySelected(moduleName) && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <div className="w-2.5 h-2.5 bg-blue-600 rounded-sm" />
                        </div>
                      )}
                    </div>
                    <span className="font-bold text-gray-900 text-lg">{moduleName}</span>
                    <span className="text-sm text-gray-500">
                      ({modulePermissions.filter(p => selectedPermissions.has(p.id)).length}/{modulePermissions.length})
                    </span>
                  </label>
                </div>

                {/* Permissions Grid */}
                <div className="p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {modulePermissions.map((permission) => (
                    <label
                      key={permission.id}
                      className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedPermissions.has(permission.id)}
                        onChange={() => togglePermission(permission.id)}
                        className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700">{permission.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving || !name.trim()}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            {saving ? 'Updating...' : 'Update Role'}
          </Button>
        </div>
      </form>
    </div>
  );
}