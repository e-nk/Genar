'use client';

import { useEffect, useState } from 'react';
import { Plus, Building2, Trash2, Upload, X, Eye, Search, Edit2, AlertTriangle } from 'lucide-react';
import Image from 'next/image';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import { toast } from 'sonner';

interface Branch {
  id: number;
  name: string;
  code: string;
  is_main: boolean;
  is_active: boolean;
  type?: string;
  level?: string;
  student_number_prefix?: string;
  serialize_students_from?: number;
  tax_id?: string;
  address?: string;
  phone?: string;
  email?: string;
  website?: string;
  logo?: string;
  logo_url?: string;
  created_at: string;
  updated_at?: string;
}

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showEditSheet, setShowEditSheet] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deletingBranch, setDeletingBranch] = useState<Branch | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    type: 'school',
    level: 'primary',
    student_number_prefix: '',
    serialize_students_from: undefined as number | undefined,
    tax_id: '',
    address: '',
    phone: '',
    email: '',
    website: '',
  });

  useEffect(() => {
    fetchBranches();
  }, []);

  const fetchBranches = async () => {
    try {
      const data = await api.get<{ branches: Branch[] }>('/api/school/branches');
      setBranches(data.branches);
    } catch (error) {
      toast.error('Failed to load branches');
    } finally {
      setLoading(false);
    }
  };

  const fetchBranchDetails = async (branchId: number): Promise<Branch | null> => {
    try {
      const branch = await api.get<Branch>(`/api/school/branches/${branchId}`);
      return branch;
    } catch (error) {
      toast.error('Failed to load branch details');
      return null;
    }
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const formDataToSend = new FormData();

      // Append all form fields
      formDataToSend.append('name', formData.name);
      formDataToSend.append('type', formData.type);
      formDataToSend.append('level', formData.level);
      formDataToSend.append('is_active', 'true'); // Always active
      if (formData.student_number_prefix) formDataToSend.append('student_number_prefix', formData.student_number_prefix);
      if (formData.serialize_students_from) formDataToSend.append('serialize_students_from', formData.serialize_students_from.toString());
      if (formData.tax_id) formDataToSend.append('tax_id', formData.tax_id);
      if (formData.address) formDataToSend.append('address', formData.address);
      if (formData.phone) formDataToSend.append('phone', formData.phone);
      if (formData.email) formDataToSend.append('email', formData.email);
      if (formData.website) formDataToSend.append('website', formData.website);

      // Append logo if selected
      if (logoFile) {
        formDataToSend.append('logo', logoFile);
      }

      if (editingBranch) {
        // Update existing branch
        await fetch(`https://api.eskolhub.com/api/school/branches/${editingBranch.id}/`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Token ${sessionStorage.getItem('auth_token')}`,
            'X-Tenant': window.location.hostname.split('.')[0],
          },
          body: formDataToSend,
        });
        toast.success('Branch updated successfully');
      } else {
        // Create new branch
        await fetch('https://api.eskolhub.com/api/school/branches/create/', {
          method: 'POST',
          headers: {
            'Authorization': `Token ${sessionStorage.getItem('auth_token')}`,
            'X-Tenant': window.location.hostname.split('.')[0],
          },
          body: formDataToSend,
        });
        toast.success('Branch created successfully');
      }

      // Reset form and refresh
      resetForm();
      fetchBranches();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save branch');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = async (branch: Branch) => {
    setLoading(true);

    // Fetch full branch details
    const fullBranch = await fetchBranchDetails(branch.id);

    if (!fullBranch) {
      setLoading(false);
      return;
    }

    setEditingBranch(fullBranch);
    setFormData({
      name: fullBranch.name,
      type: fullBranch.type || 'school',
      level: fullBranch.level || 'primary',
      student_number_prefix: fullBranch.student_number_prefix || '',
      serialize_students_from: fullBranch.serialize_students_from,
      tax_id: fullBranch.tax_id || '',
      address: fullBranch.address || '',
      phone: fullBranch.phone || '',
      email: fullBranch.email || '',
      website: fullBranch.website || '',
    });

    // Set logo preview if exists
    if (fullBranch.logo_url) {
      setLogoPreview(fullBranch.logo_url);
    }

    setShowEditSheet(true);
    setLoading(false);
  };

  const handleDeleteClick = (branch: Branch) => {
    setDeletingBranch(branch);
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingBranch) return;

    setDeleting(true);
    try {
      await api.delete(`/api/school/branches/${deletingBranch.id}`);
      toast.success('Branch deleted successfully');
      setShowDeleteModal(false);
      setDeletingBranch(null);
      setShowEditSheet(false);
      resetForm();
      fetchBranches();
    } catch (error) {
      toast.error('Failed to delete branch');
    } finally {
      setDeleting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'school',
      level: 'primary',
      student_number_prefix: '',
      serialize_students_from: undefined,
      tax_id: '',
      address: '',
      phone: '',
      email: '',
      website: '',
    });
    setLogoFile(null);
    setLogoPreview(null);
    setEditingBranch(null);
    setShowCreateDialog(false);
    setShowEditSheet(false);
  };

  const filteredBranches = branches.filter(branch => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      branch.name.toLowerCase().includes(query) ||
      branch.code.toLowerCase().includes(query)
    );
  });

  const renderFormFields = () => (
    <div className="space-y-3">
      {/* Logo Upload */}
      <div className="flex flex-col items-center gap-3 p-3 border-2 border-dashed border-gray-300 rounded-lg">
        {logoPreview ? (
          <div className="relative w-24 h-24">
            <Image
              src={logoPreview}
              alt="Branch logo"
              fill
              className="object-contain rounded-lg"
            />
            <button
              type="button"
              onClick={() => {
                setLogoFile(null);
                setLogoPreview(null);
              }}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <div className="w-24 h-24 bg-gray-100 rounded-lg flex items-center justify-center">
            <Upload className="w-6 h-6 text-gray-400" />
          </div>
        )}
        <div className="text-center">
          <label htmlFor="logo" className="cursor-pointer hover:underline text-sm" style={{ color: '#1E293B' }}>
            {logoPreview ? 'Change Logo' : 'Upload Logo'}
          </label>
          <input
            id="logo"
            type="file"
            accept="image/*"
            onChange={handleLogoChange}
            className="hidden"
          />
          <p className="text-xs text-gray-500 mt-1">PNG, JPG up to 5MB</p>
        </div>
      </div>

      {/* Form Fields */}
      <div>
        <label htmlFor="name" className="block text-xs font-medium text-gray-700 mb-1">Branch Name *</label>
        <input
          id="name"
          type="text"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g., Downtown Campus"
          className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="type" className="block text-xs font-medium text-gray-700 mb-1">Branch Type *</label>
          <select
            id="type"
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value })}
            className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
            required
          >
            <option value="campus">Campus</option>
            <option value="section">Section</option>
            <option value="school">School</option>
          </select>
        </div>

        <div>
          <label htmlFor="level" className="block text-xs font-medium text-gray-700 mb-1">Education Level *</label>
          <select
            id="level"
            value={formData.level}
            onChange={(e) => setFormData({ ...formData, level: e.target.value })}
            className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
            required
          >
            <option value="group">Group</option>
            <option value="kindergarten">Kindergarten</option>
            <option value="primary">Primary</option>
            <option value="secondary">Secondary</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="student_number_prefix" className="block text-xs font-medium text-gray-700 mb-1">Student Number Prefix</label>
          <input
            id="student_number_prefix"
            type="text"
            value={formData.student_number_prefix}
            onChange={(e) => setFormData({ ...formData, student_number_prefix: e.target.value.toUpperCase() })}
            placeholder="e.g., CIA"
            className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
            maxLength={10}
          />
          <p className="text-xs text-gray-500 mt-1">For admission numbers (e.g., CIA001)</p>
        </div>

        <div>
          <label htmlFor="serialize_students_from" className="block text-xs font-medium text-gray-700 mb-1">Serialize Students From</label>
          <input
            id="serialize_students_from"
            type="number"
            value={formData.serialize_students_from || ''}
            onChange={(e) => setFormData({ ...formData, serialize_students_from: e.target.value ? parseInt(e.target.value) : undefined })}
            placeholder="e.g., 1000"
            className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
            min="1"
          />
          <p className="text-xs text-gray-500 mt-1">Starting student ID number</p>
        </div>
      </div>

      <div>
        <label htmlFor="tax_id" className="block text-xs font-medium text-gray-700 mb-1">Tax ID / PIN / Registration Number</label>
        <input
          id="tax_id"
          type="text"
          value={formData.tax_id}
          onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
          placeholder="e.g., P051234567X"
          className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="phone" className="block text-xs font-medium text-gray-700 mb-1">Phone Number</label>
          <input
            id="phone"
            type="text"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="+254 700 000000"
            className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
          />
        </div>

        <div>
          <label htmlFor="email" className="block text-xs font-medium text-gray-700 mb-1">Email Address</label>
          <input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="branch@school.com"
            className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
          />
        </div>
      </div>

      <div>
        <label htmlFor="website" className="block text-xs font-medium text-gray-700 mb-1">Website</label>
        <input
          id="website"
          type="url"
          value={formData.website}
          onChange={(e) => setFormData({ ...formData, website: e.target.value })}
          placeholder="https://branch.school.com"
          className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
        />
      </div>

      <div>
        <label htmlFor="address" className="block text-xs font-medium text-gray-700 mb-1">Physical Address</label>
        <textarea
          id="address"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          placeholder="123 Street Name, City"
          className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 resize-none"
          rows={2}
        />
      </div>

    </div>
  );

  if (loading && branches.length === 0) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading branches...</p>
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
              <h1 className="text-2xl font-bold text-gray-900">Branches</h1>
              <p className="text-sm text-gray-600 mt-0.5">
                Manage your school's branch locations
              </p>
            </div>
            <button
              onClick={() => setShowCreateDialog(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
              style={{ backgroundColor: '#1E293B' }}
            >
              <Plus className="w-4 h-4" />
              Add Branch
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search branches by name or code..."
              className="w-full pl-10 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
            />
          </div>


          {/* Branches Table */}
          {filteredBranches.length === 0 && !searchQuery ? (
            <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ backgroundColor: '#D0E76A' }}
              >
                <Building2 className="w-8 h-8 text-gray-800" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Branches Yet</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Get started by creating your first branch location
              </p>
              <button
                onClick={() => setShowCreateDialog(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#1E293B' }}
              >
                <Plus className="w-4 h-4" />
                Create Your First Branch
              </button>
            </div>
          ) : filteredBranches.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
              <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600">No branches match your search</p>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Code
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {filteredBranches.map((branch) => (
                      <tr
                        key={branch.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            {branch.logo_url ? (
                              <div className="w-8 h-8 rounded-lg overflow-hidden flex-shrink-0">
                                <Image
                                  src={branch.logo_url}
                                  alt={branch.name}
                                  width={32}
                                  height={32}
                                  className="object-contain"
                                />
                              </div>
                            ) : (
                              <div
                                className="p-2 rounded-lg flex-shrink-0"
                                style={{ backgroundColor: '#D0E76A' }}
                              >
                                <Building2 className="w-4 h-4 text-gray-800" />
                              </div>
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-medium text-gray-900">{branch.name}</p>
                                {branch.is_main && (
                                  <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs font-medium rounded">
                                    Main
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-900">{branch.code}</p>
                        </td>
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleEdit(branch)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors"
                            style={{ color: '#1E293B' }}
                          >
                            <Eye className="w-4 h-4" />
                            Update
                          </button>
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

      {/* Create Branch Modal */}
      {showCreateDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !saving && setShowCreateDialog(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Create New Branch</h2>
              <button
                type="button"
                onClick={() => !saving && setShowCreateDialog(false)}
                disabled={saving}
                className="p-1 hover:bg-lime-200 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4">
              {renderFormFields()}
            </form>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCreateDialog(false)}
                disabled={saving}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={saving}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {saving ? (
                  <>
                    <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Creating...
                  </>
                ) : (
                  'Create Branch'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Branch Slide-in Form */}
      {showEditSheet && (
        <div className="fixed inset-0 z-50 flex items-center justify-end">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !saving && setShowEditSheet(false)}
          ></div>

          <div className="relative bg-white shadow-2xl w-full max-w-md h-full overflow-y-auto flex flex-col">
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <div className="flex items-center gap-2">
                <Edit2 className="w-4 h-4 text-gray-800" />
                <div>
                  <h2 className="text-base font-semibold text-gray-900">
                    {editingBranch?.name || 'Branch'}
                  </h2>
                  <p className="text-xs text-gray-700">Update record</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !saving && setShowEditSheet(false)}
                disabled={saving}
                className="p-1 hover:bg-lime-200 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Form Content */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4">
              {renderFormFields()}

              {/* Delete Button (only for non-main branches) */}
              {editingBranch && !editingBranch.is_main && (
                <div className="pt-4 border-t border-gray-200">
                  <button
                    type="button"
                    onClick={() => handleDeleteClick(editingBranch)}
                    className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 cursor-pointer transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete Branch
                  </button>
                </div>
              )}
            </form>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowEditSheet(false)}
                disabled={saving}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={saving}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {saving ? (
                  <>
                    <div className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    Updating...
                  </>
                ) : (
                  'Update Branch'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {showDeleteModal && deletingBranch && (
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
                <h2 className="text-base font-semibold text-gray-900">Delete Branch?</h2>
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
                You are about to delete the branch <strong>{deletingBranch.name}</strong>. This action will:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 pl-2">
                <li>Remove this branch from the system</li>
                <li>Affect all data associated with this branch</li>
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
