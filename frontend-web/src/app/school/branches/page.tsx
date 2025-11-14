'use client';

import { useEffect, useState } from 'react';
import { Plus, ChevronRight, Upload, X, Trash2, Image as ImageIcon } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Branch {
  id: number;
  name: string;
  code: string;
  is_main: boolean;
  is_active: boolean;
  address: string;
  phone: string;
  email: string;
  website?: string;
  logo?: File | null;
  logo_url?: string | null;
  type?: 'campus' | 'section' | 'school';
  level?: 'group' | 'kindergarten' | 'primary' | 'secondary';
  serialize_students_from?: number | null;
  student_number_prefix?: string;
  tax_id?: string;
  created_at: string;
}

const BRANCH_TYPES = [
  { value: 'campus', label: 'Campus' },
  { value: 'section', label: 'Section' },
  { value: 'school', label: 'School' },
];

const BRANCH_LEVELS = [
  { value: 'group', label: 'Group' },
  { value: 'kindergarten', label: 'Kindergarten' },
  { value: 'primary', label: 'Primary' },
  { value: 'secondary', label: 'Secondary' },
];

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    address: '',
    phone: '',
    email: '',
    website: '',
    type: 'school' as 'campus' | 'section' | 'school',
    level: 'primary' as 'group' | 'kindergarten' | 'primary' | 'secondary',
    serialize_students_from: '',
    student_number_prefix: '',
    tax_id: '',
  });

  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);

  useEffect(() => {
    fetchBranches();
  }, []);

  const fetchBranches = async () => {
    try {
      // Add timestamp to prevent browser caching
      const timestamp = new Date().getTime();
      console.log('🔄 Fetching branches with timestamp:', timestamp);
      const data = await api.get<{ branches: any[] }>(`/api/school/branches?_=${timestamp}`);
      console.log('✅ Fetched branches count:', data.branches.length);
      console.log('📋 RAW Response:', data);
      console.log('📋 First branch keys:', data.branches[0] ? Object.keys(data.branches[0]) : 'No branches');
      console.log('📋 First branch full:', data.branches[0]);
      setBranches(data.branches);
    } catch (error) {
      console.error('❌ Error fetching branches:', error);
      toast.error('Failed to load branches');
    } finally {
      setLoading(false);
    }
  };

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      // Create FormData for consistency with update endpoint
      const formDataToSend = new FormData();

      // Append all form fields
      Object.entries(formData).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          formDataToSend.append(key, value.toString());
        }
      });

      // Explicitly set is_active to true for new branches
      formDataToSend.append('is_active', 'true');

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/school/branches/create/`, {
        method: 'POST',
        headers: {
          'Authorization': `Token ${sessionStorage.getItem('auth_token')}`,
          'X-Tenant': window.location.hostname.split('.')[0],
        },
        credentials: 'include',
        body: formDataToSend,
      });

      if (!response.ok) {
        const error = await response.json();
        console.error('Create branch error:', error);
        // Handle validation errors
        if (error.code) {
          throw new Error(error.code[0] || error.code);
        }
        throw new Error(error.error || error.detail || 'Failed to create branch');
      }

      const result = await response.json();
      console.log('Branch created:', result);

      // Fetch fresh data first, then close modal
      await fetchBranches();

      toast.success('Branch created successfully');
      setShowAddModal(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create branch');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingBranch) return;

    setSubmitting(true);

    try {
      // Create FormData to handle file upload
      const formDataToSend = new FormData();

      // Append all form fields
      Object.entries(formData).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          formDataToSend.append(key, value.toString());
        }
      });

      // Append logo file if exists
      if (logoFile) {
        formDataToSend.append('logo', logoFile);
      }

      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/school/branches/${editingBranch.id}/`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Token ${sessionStorage.getItem('auth_token')}`,
          'X-Tenant': window.location.hostname.split('.')[0],
        },
        credentials: 'include',
        body: formDataToSend,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to update branch');
      }

      const result = await response.json();
      console.log('Branch updated:', result);

      // Small delay to ensure backend processing is complete
      await new Promise(resolve => setTimeout(resolve, 300));

      // Fetch fresh data first, then close modal
      await fetchBranches();

      toast.success('Branch updated successfully');
      setShowEditModal(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update branch');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBranch = async () => {
    if (!editingBranch) return;

    setSubmitting(true);

    try {
      await api.delete(`/api/school/branches/${editingBranch.id}`);

      // Fetch fresh data first
      await fetchBranches();

      toast.success('Branch deleted successfully');
      setShowDeleteConfirm(false);
      setShowEditModal(false);
      resetForm();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete branch');
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (branch: Branch) => {
    setEditingBranch(branch);
    setFormData({
      name: branch.name,
      code: branch.code,
      address: branch.address,
      phone: branch.phone,
      email: branch.email,
      website: branch.website || '',
      type: branch.type || 'school',
      level: branch.level || 'primary',
      serialize_students_from: branch.serialize_students_from?.toString() || '',
      student_number_prefix: branch.student_number_prefix || '',
      tax_id: branch.tax_id || '',
    });
    setLogoPreview(branch.logo_url || null);
    setShowEditModal(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      code: '',
      address: '',
      phone: '',
      email: '',
      website: '',
      type: 'school',
      level: 'primary',
      serialize_students_from: '',
      student_number_prefix: '',
      tax_id: '',
    });
    setLogoPreview(null);
    setLogoFile(null);
    setEditingBranch(null);
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setLogoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveLogo = () => {
    setLogoPreview(null);
    setLogoFile(null);
    // TODO: Also remove from R2 if updating existing branch
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading branches...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      {/* Header */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="p-4" style={{ backgroundColor: '#D0E76A' }}>
          <div className="flex items-center justify-between">
            <h1 className="text-lg font-bold text-gray-900">School Branches</h1>
            <Button
              onClick={() => setShowAddModal(true)}
              className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Branch
            </Button>
          </div>
        </div>
      </div>

      {/* Branches Table */}
      {branches.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <ImageIcon className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Branches Found</h3>
          <p className="text-gray-600 mb-6">Get started by adding your first branch</p>
          <Button
            onClick={() => setShowAddModal(true)}
            className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add First Branch
          </Button>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead style={{ backgroundColor: '#D0E76A' }}>
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">Branch</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">Type & Level</th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-900">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {branches.map((branch) => (
                <tr
                  key={branch.id}
                  className="hover:bg-blue-50 transition-colors cursor-pointer"
                  onClick={() => openEditModal(branch)}
                >
                  <td className="px-4 py-4">
                    <div className="flex items-center gap-3">
                      {/* Branch Logo */}
                      <div className="w-12 h-12 rounded-lg bg-gray-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {branch.logo_url ? (
                          <img src={branch.logo_url} alt={branch.name} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon className="w-6 h-6 text-gray-400" />
                        )}
                      </div>

                      {/* Branch Info */}
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{branch.name}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{branch.address || 'No address provided'}</p>
                      </div>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <div className="space-y-1">
                      <p className="text-sm font-medium text-gray-900 capitalize">
                        {branch.type || 'Not set'}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {branch.level || 'Not set'}
                      </p>
                    </div>
                  </td>

                  <td className="px-4 py-4">
                    <div className="flex items-center justify-end">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openEditModal(branch);
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-700 hover:bg-blue-100 rounded-lg transition-colors"
                      >
                        <span>View</span>
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Branch Modal (Center) */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowAddModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden flex flex-col" style={{ maxHeight: '90vh' }}>
            <div className="px-5 py-4 flex items-center justify-between flex-shrink-0" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Add Branch</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <form onSubmit={handleAddBranch} id="add-branch-form" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Branch Name *</Label>
                    <Input
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., California Campus"
                    />
                  </div>

                  <div>
                    <Label>Branch Code *</Label>
                    <Input
                      required
                      value={formData.code}
                      onChange={(e) => setFormData({ ...formData, code: e.target.value.toLowerCase() })}
                      placeholder="e.g., california"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Type *</Label>
                    <Select
                      value={formData.type}
                      onValueChange={(value: any) => setFormData({ ...formData, type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BRANCH_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Level *</Label>
                    <Select
                      value={formData.level}
                      onValueChange={(value: any) => setFormData({ ...formData, level: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BRANCH_LEVELS.map((level) => (
                          <SelectItem key={level.value} value={level.value}>
                            {level.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Serialize Students From</Label>
                    <Input
                      value={formData.serialize_students_from}
                      onChange={(e) => setFormData({ ...formData, serialize_students_from: e.target.value })}
                      placeholder="e.g., 1000"
                    />
                  </div>

                  <div>
                    <Label>Student Number Prefix</Label>
                    <Input
                      value={formData.student_number_prefix}
                      onChange={(e) => setFormData({ ...formData, student_number_prefix: e.target.value })}
                      placeholder="e.g., CAL"
                    />
                  </div>
                </div>

                <div>
                  <Label>Tax ID/PIN/Number</Label>
                  <Input
                    value={formData.tax_id}
                    onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
                    placeholder="e.g., P051234567A"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Phone</Label>
                    <Input
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="+254 700 000000"
                    />
                  </div>

                  <div>
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="branch@school.com"
                    />
                  </div>
                </div>

                <div>
                  <Label>Address</Label>
                  <Input
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    placeholder="California Square, Waudo Street, Eastleigh"
                  />
                </div>

                <div>
                  <Label>Website</Label>
                  <Input
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    placeholder="https://branch.school.com"
                  />
                </div>
              </form>
            </div>

            <div className="px-6 py-4 bg-gray-50 flex items-center justify-end gap-3 flex-shrink-0">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowAddModal(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="add-branch-form"
                disabled={submitting}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                {submitting ? 'Creating...' : 'Create Branch'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Branch Modal (Right Side) */}
      {showEditModal && editingBranch && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowEditModal(false)}
          ></div>

          <div className="absolute right-0 top-0 h-full w-full max-w-xl bg-white shadow-2xl flex flex-col">
            {/* Header */}
            <div className="px-5 py-3 border-b border-gray-200 flex-shrink-0">
              <h2 className="text-lg font-bold text-gray-900">{editingBranch.name}</h2>
              <p className="text-xs text-gray-600 mt-0.5">Update Record</p>
            </div>

            {/* Form */}
            <div className="flex-1 overflow-y-auto p-5">
              <form onSubmit={handleUpdateBranch} id="edit-branch-form" className="space-y-4">
                {/* Logo Section */}
                <div className="space-y-3">
                  <Label>Branch Logo</Label>
                  <div className="flex items-center gap-4">
                    {/* Logo Preview */}
                    <div className="w-24 h-24 rounded-lg bg-gray-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                      {logoPreview ? (
                        <img src={logoPreview} alt="Branch logo" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-10 h-10 text-gray-400" />
                      )}
                    </div>

                    {/* Upload & Remove Buttons */}
                    <div className="flex gap-2">
                      <label>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoChange}
                          className="hidden"
                        />
                        <span className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer">
                          <Upload className="w-4 h-4" />
                          Upload
                        </span>
                      </label>

                      {logoPreview && (
                        <button
                          type="button"
                          onClick={handleRemoveLogo}
                          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 bg-white border border-red-300 rounded-lg hover:bg-red-50"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div>
                  <Label>Branch Name *</Label>
                  <Input
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Type *</Label>
                    <Select
                      value={formData.type}
                      onValueChange={(value: any) => setFormData({ ...formData, type: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BRANCH_TYPES.map((type) => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label>Level *</Label>
                    <Select
                      value={formData.level}
                      onValueChange={(value: any) => setFormData({ ...formData, level: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {BRANCH_LEVELS.map((level) => (
                          <SelectItem key={level.value} value={level.value}>
                            {level.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Serialize Students From</Label>
                    <Input
                      value={formData.serialize_students_from}
                      onChange={(e) => setFormData({ ...formData, serialize_students_from: e.target.value })}
                      placeholder="e.g., 1000"
                    />
                  </div>

                  <div>
                    <Label>Student Number Prefix</Label>
                    <Input
                      value={formData.student_number_prefix}
                      onChange={(e) => setFormData({ ...formData, student_number_prefix: e.target.value })}
                      placeholder="e.g., CAL"
                    />
                  </div>
                </div>

                <div>
                  <Label>Tax ID/PIN/Number</Label>
                  <Input
                    value={formData.tax_id}
                    onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Phone</Label>
                    <Input
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>

                  <div>
                    <Label>Email</Label>
                    <Input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label>Address</Label>
                  <Input
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  />
                </div>

                <div>
                  <Label>Website</Label>
                  <Input
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  />
                </div>

                {/* Delete Button */}
                {!editingBranch.is_main && (
                  <div className="pt-4 border-t border-gray-200">
                    <p
                      onClick={() => setShowDeleteConfirm(true)}
                      className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-600 cursor-pointer transition-colors group"
                    >
                      <Trash2 className="w-4 h-4 group-hover:text-red-600" />
                      <span>Delete Branch</span>
                    </p>
                  </div>
                )}
              </form>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 flex items-center justify-end gap-3 flex-shrink-0 border-t border-gray-200">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowEditModal(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                form="edit-branch-form"
                disabled={submitting}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                {submitting ? 'Saving...' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowDeleteConfirm(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md p-6">
            <div className="flex items-start gap-4 mb-4">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <Trash2 className="w-5 h-5 text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Branch</h3>
                <p className="text-sm text-gray-600">
                  This action cannot be undone. This will permanently delete the branch and all associated data.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDeleteConfirm(false)}
                disabled={submitting}
              >
                Cancel
              </Button>
              <Button
                onClick={handleDeleteBranch}
                disabled={submitting}
                className="bg-red-600 hover:bg-red-700 text-white"
              >
                {submitting ? 'Deleting...' : 'Delete Branch'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
