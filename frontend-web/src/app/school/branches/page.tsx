'use client';

import { useEffect, useState } from 'react';
import { Plus, Building2, MapPin, Phone, Mail, Edit, Trash2, Check, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

interface Branch {
  id: number;
  name: string;
  code: string;
  is_main: boolean;
  is_active: boolean;
  type?: string;
  level?: string;
  address: string;
  phone: string;
  email: string;
  created_at: string;
}

export default function BranchesPage() {
  const [branches, setBranches] = useState<Branch[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    type: 'school',
    level: 'primary',
    address: '',
    phone: '',
    email: '',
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingBranch) {
        // Update existing branch
        await api.patch(`/api/school/branches/${editingBranch.id}`, formData);
        toast.success('Branch updated successfully');
      } else {
        // Create new branch
        await api.post('/api/school/branches/create', formData);
        toast.success('Branch created successfully');
      }

      // Reset form and refresh
      setFormData({ name: '', code: '', type: 'school', level: 'primary', address: '', phone: '', email: '' });
      setShowCreateForm(false);
      setEditingBranch(null);
      fetchBranches();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save branch');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (branch: Branch) => {
    setEditingBranch(branch);
    setFormData({
      name: branch.name,
      code: branch.code,
      type: branch.type || 'school',
      level: branch.level || 'primary',
      address: branch.address,
      phone: branch.phone,
      email: branch.email,
    });
    setShowCreateForm(true);
  };

  const handleDelete = async (branch: Branch) => {
    if (!confirm(`Are you sure you want to delete ${branch.name}?`)) return;

    try {
      await api.delete(`/api/school/branches/${branch.id}`);
      toast.success('Branch deleted successfully');
      fetchBranches();
    } catch (error) {
      toast.error('Failed to delete branch');
    }
  };

  const cancelForm = () => {
    setShowCreateForm(false);
    setEditingBranch(null);
    setFormData({ name: '', code: '', type: 'school', level: 'primary', address: '', phone: '', email: '' });
  };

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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">School Branches</h1>
          <p className="text-gray-600">Manage your school's branch locations</p>
        </div>
        {!showCreateForm && (
          <Button
            onClick={() => setShowCreateForm(true)}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Branch
          </Button>
        )}
      </div>

      {/* Create/Edit Form */}
      {showCreateForm && (
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">
              {editingBranch ? 'Edit Branch' : 'Create New Branch'}
            </h2>
            <button onClick={cancelForm} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Branch Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Downtown Campus"
                  required
                />
              </div>

              <div>
                <Label htmlFor="code">Branch Code *</Label>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toLowerCase() })}
                  placeholder="e.g., downtown"
                  required
                  disabled={!!editingBranch}
                />
                <p className="text-xs text-gray-500 mt-1">Lowercase, no spaces</p>
              </div>

              <div>
                <Label htmlFor="type">Branch Type</Label>
                <Select
                  value={formData.type}
                  onValueChange={(value) => setFormData({ ...formData, type: value })}
                >
                  <SelectTrigger className="w-full">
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
                <Label htmlFor="level">Education Level</Label>
                <Select
                  value={formData.level}
                  onValueChange={(value) => setFormData({ ...formData, level: value })}
                >
                  <SelectTrigger className="w-full">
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

              <div>
                <Label htmlFor="phone">Phone Number</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+254 700 000000"
                />
              </div>

              <div>
                <Label htmlFor="email">Email Address</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="branch@school.com"
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="address">Physical Address</Label>
                <Textarea
                  id="address"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  placeholder="123 Street Name, City"
                  rows={3}
                />
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-4">
              <Button type="button" variant="outline" onClick={cancelForm}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-school-primary-blue hover:bg-school-primary-violet"
              >
                {loading ? 'Saving...' : editingBranch ? 'Update Branch' : 'Create Branch'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Branches Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {branches.map((branch) => (
          <div
            key={branch.id}
            className="bg-white rounded-xl p-6 border border-gray-200 hover:shadow-lg transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Building2 className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">{branch.name}</h3>
                  <p className="text-sm text-gray-500">{branch.code}</p>
                  <div className="flex gap-2 mt-1">
                    {branch.type && (
                      <span className="bg-blue-100 text-blue-700 text-xs font-medium px-2 py-0.5 rounded capitalize">
                        {branch.type}
                      </span>
                    )}
                    {branch.level && (
                      <span className="bg-purple-100 text-purple-700 text-xs font-medium px-2 py-0.5 rounded capitalize">
                        {branch.level}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              {branch.is_main && (
                <span className="bg-green-100 text-green-700 text-xs font-medium px-2.5 py-1 rounded">
                  Main
                </span>
              )}
            </div>

            <div className="space-y-2 mb-4">
              {branch.address && (
                <div className="flex items-start gap-2 text-sm text-gray-600">
                  <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{branch.address}</span>
                </div>
              )}
              {branch.phone && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Phone className="w-4 h-4 flex-shrink-0" />
                  <span>{branch.phone}</span>
                </div>
              )}
              {branch.email && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Mail className="w-4 h-4 flex-shrink-0" />
                  <span>{branch.email}</span>
                </div>
              )}
            </div>

            {!branch.is_main && (
              <div className="flex gap-2 pt-4 border-t border-gray-200">
                <Button
                  onClick={() => handleEdit(branch)}
                  variant="outline"
                  size="sm"
                  className="flex-1"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Button>
                <Button
                  onClick={() => handleDelete(branch)}
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}