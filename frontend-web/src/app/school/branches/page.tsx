'use client';

import { useEffect, useState } from 'react';
import { Plus, Building2, Trash2, Upload, X, Eye, Search, ChevronDown, Edit2 } from 'lucide-react';
import Image from 'next/image';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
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
  const [showActionsMenu, setShowActionsMenu] = useState(false);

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
    setLoading(true);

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
      setLoading(false);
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

  const handleDelete = async (branch: Branch) => {
    if (!confirm(`Are you sure you want to delete ${branch.name}?`)) return;

    try {
      await api.delete(`/api/school/branches/${branch.id}`);
      toast.success('Branch deleted successfully');
      setShowEditSheet(false);
      resetForm();
      fetchBranches();
    } catch (error) {
      toast.error('Failed to delete branch');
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
      branch.code.toLowerCase().includes(query) ||
      (branch.type && branch.type.toLowerCase().includes(query)) ||
      (branch.level && branch.level.toLowerCase().includes(query))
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
          <Label htmlFor="logo" className="cursor-pointer text-school-primary-blue hover:underline text-sm">
            {logoPreview ? 'Change Logo' : 'Upload Logo'}
          </Label>
          <Input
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
        <Label htmlFor="name" className="text-sm font-medium text-gray-700 mb-1.5 block">Branch Name *</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
          placeholder="e.g., Downtown Campus"
          className="h-9 text-sm"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="type" className="text-sm font-medium text-gray-700 mb-1.5 block">Branch Type *</Label>
          <Select
            value={formData.type}
            onValueChange={(value) => setFormData({ ...formData, type: value })}
          >
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="campus">Campus</SelectItem>
              <SelectItem value="section">Section</SelectItem>
              <SelectItem value="school">School</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="level" className="text-sm font-medium text-gray-700 mb-1.5 block">Education Level *</Label>
          <Select
            value={formData.level}
            onValueChange={(value) => setFormData({ ...formData, level: value })}
          >
            <SelectTrigger className="h-9 text-sm">
              <SelectValue placeholder="Select level" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="group">Group</SelectItem>
              <SelectItem value="kindergarten">Kindergarten</SelectItem>
              <SelectItem value="primary">Primary</SelectItem>
              <SelectItem value="secondary">Secondary</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="student_number_prefix" className="text-sm font-medium text-gray-700 mb-1.5 block">Student Number Prefix</Label>
          <Input
            id="student_number_prefix"
            value={formData.student_number_prefix}
            onChange={(e) => setFormData({ ...formData, student_number_prefix: e.target.value.toUpperCase() })}
            placeholder="e.g., CIA"
            className="h-9 text-sm"
            maxLength={10}
          />
          <p className="text-xs text-gray-500 mt-1">For admission numbers (e.g., CIA001)</p>
        </div>

        <div>
          <Label htmlFor="serialize_students_from" className="text-sm font-medium text-gray-700 mb-1.5 block">Serialize Students From</Label>
          <Input
            id="serialize_students_from"
            type="number"
            value={formData.serialize_students_from || ''}
            onChange={(e) => setFormData({ ...formData, serialize_students_from: e.target.value ? parseInt(e.target.value) : undefined })}
            placeholder="e.g., 1000"
            className="h-9 text-sm"
            min="1"
          />
          <p className="text-xs text-gray-500 mt-1">Starting student ID number</p>
        </div>
      </div>

      <div>
        <Label htmlFor="tax_id" className="text-sm font-medium text-gray-700 mb-1.5 block">Tax ID / PIN / Registration Number</Label>
        <Input
          id="tax_id"
          value={formData.tax_id}
          onChange={(e) => setFormData({ ...formData, tax_id: e.target.value })}
          placeholder="e.g., P051234567X"
          className="h-9 text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor="phone" className="text-sm font-medium text-gray-700 mb-1.5 block">Phone Number</Label>
          <Input
            id="phone"
            value={formData.phone}
            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            placeholder="+254 700 000000"
            className="h-9 text-sm"
          />
        </div>

        <div>
          <Label htmlFor="email" className="text-sm font-medium text-gray-700 mb-1.5 block">Email Address</Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => setFormData({ ...formData, email: e.target.value })}
            placeholder="branch@school.com"
            className="h-9 text-sm"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="website" className="text-sm font-medium text-gray-700 mb-1.5 block">Website</Label>
        <Input
          id="website"
          type="url"
          value={formData.website}
          onChange={(e) => setFormData({ ...formData, website: e.target.value })}
          placeholder="https://branch.school.com"
          className="h-9 text-sm"
        />
      </div>

      <div>
        <Label htmlFor="address" className="text-sm font-medium text-gray-700 mb-1.5 block">Physical Address</Label>
        <Textarea
          id="address"
          value={formData.address}
          onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          placeholder="123 Street Name, City"
          className="text-sm resize-none"
          rows={2}
        />
      </div>

    </div>
  );

  if (loading && branches.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading branches...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      {/* Compact Header */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="p-4" style={{ backgroundColor: '#D0E76A' }}>
          <div className="flex items-center justify-between gap-4">
            {/* Left: Title */}
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-white/40">
                <Building2 className="w-5 h-5 text-gray-800" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">Branches</h1>
                <p className="text-sm text-gray-700">Manage your school's branch locations</p>
              </div>
            </div>

            {/* Right: Actions Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-sm"
                style={{ backgroundColor: '#1E293B' }}
              >
                Actions
                <ChevronDown className="w-4 h-4" />
              </button>

              {showActionsMenu && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                  <div className="p-2">
                    <button
                      onClick={() => {
                        setShowActionsMenu(false);
                        setShowCreateDialog(true);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Branch</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <div className="p-4 bg-white border-t border-gray-200">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search branches by name, code, type, or level..."
              className="pl-10"
            />
          </div>
        </div>
      </div>

      {/* Results Count */}
      {searchQuery && (
        <p className="text-sm text-gray-600">
          Found {filteredBranches.length} branch{filteredBranches.length !== 1 ? 'es' : ''}
        </p>
      )}

      {/* Create Branch Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto p-0">
          <div className="px-4 py-3 flex items-center justify-between" style={{ backgroundColor: '#D0E76A' }}>
            <h2 className="text-base font-semibold text-gray-900">Create New Branch</h2>
            <button
              type="button"
              onClick={resetForm}
              className="p-1 hover:bg-black/10 rounded-lg transition-colors"
            >
              <X className="w-4 h-4 text-gray-800" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="p-4">
            {renderFormFields()}
            <div className="flex gap-2 justify-end pt-4 mt-4 border-t">
              <Button type="button" variant="outline" onClick={resetForm} className="h-9 text-sm">
                Cancel
              </Button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 rounded-lg text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {loading ? 'Creating...' : 'Create Branch'}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Branch Sheet */}
      <Sheet open={showEditSheet} onOpenChange={setShowEditSheet}>
        <SheetContent className="overflow-y-auto w-full sm:max-w-md p-0">
          <div className="px-4 py-3" style={{ backgroundColor: '#D0E76A' }}>
            <div className="flex items-center justify-between">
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
                onClick={resetForm}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                {/* <X className="w-4 h-4 text-gray-800" /> */}
              </button>
            </div>
          </div>
          <form onSubmit={handleSubmit} className="p-4">
            {renderFormFields()}

            {/* Delete Option */}
            {editingBranch && !editingBranch.is_main && (
              <div className="mt-4 pt-4 border-t">
                <p
                  onClick={() => editingBranch && handleDelete(editingBranch)}
                  className="flex items-center gap-2 text-sm text-gray-600 hover:text-red-600 cursor-pointer transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Branch</span>
                </p>
              </div>
            )}

            <div className="flex gap-2 justify-end pt-4 mt-4 border-t">
              <Button type="button" variant="outline" onClick={resetForm} className="h-9 text-sm">
                Cancel
              </Button>
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 rounded-lg text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {loading ? 'Updating...' : 'Update Branch'}
              </button>
            </div>
          </form>
        </SheetContent>
      </Sheet>

      {/* Branches Table */}
      {filteredBranches.length === 0 && !searchQuery ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4" style={{ backgroundColor: '#E0F2FE' }}>
            <Building2 className="w-8 h-8" style={{ color: '#1E293B' }} />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Branches Yet</h3>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            Get started by creating your first branch location.
          </p>
          <button
            onClick={() => setShowCreateDialog(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
            style={{ backgroundColor: '#1E293B' }}
          >
            <Plus className="w-5 h-5" />
            Create Branch
          </button>
        </div>
      ) : filteredBranches.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <Search className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600">No branches match your search</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  Code
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  Level
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                  Branch ID
                </th>
                <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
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
                  <td className="px-3 py-2">
                    <div className="flex items-center gap-2">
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
                          className="p-1.5 rounded-lg flex-shrink-0"
                          style={{ backgroundColor: '#D0E76A' }}
                        >
                          <Building2 className="w-4 h-4 text-gray-800" />
                        </div>
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium text-gray-900">{branch.name}</p>
                          {branch.is_main && (
                            <span className="bg-green-100 text-green-700 text-xs font-medium px-1.5 py-0.5 rounded">
                              Main
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2 text-sm text-gray-700">
                    {branch.code}
                  </td>
                  <td className="px-3 py-2 text-sm text-gray-700 capitalize">
                    {branch.type || '-'}
                  </td>
                  <td className="px-3 py-2 text-sm text-gray-700 capitalize">
                    {branch.level || '-'}
                  </td>
                  <td className="px-3 py-2 text-sm text-gray-700">
                    {branch.id}
                  </td>
                  <td className="px-3 py-2">
                    <button
                      onClick={() => handleEdit(branch)}
                      className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
                      style={{ color: '#1E293B' }}
                    >
                      <Eye className="w-4 h-4" />
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
