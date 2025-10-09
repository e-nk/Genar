'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Building2, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import type { CreateSchoolRequest, CreateSchoolResponse } from '@eskolhub/types';

export default function CreateSchoolPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [createdSchool, setCreatedSchool] = useState<CreateSchoolResponse['school'] | null>(null);
  const [formData, setFormData] = useState<CreateSchoolRequest>({
    name: '',
    code: '',
    subdomain: '',
    is_group: false,
    is_multi_branch: false,
    plan: 'trial',
    max_students: 500,
    max_staff: 50,
    storage_limit_gb: 10,
    admin_email: '',
    admin_password: '',
    admin_first_name: '',
    admin_last_name: '',
  });

  const handleChange = (field: keyof CreateSchoolRequest, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const validateCode = (code: string) => {
    return /^[a-z0-9]+$/.test(code);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateCode(formData.code)) {
      toast.error('School code must be lowercase alphanumeric only');
      return;
    }

    if (!validateCode(formData.subdomain)) {
      toast.error('Subdomain must be lowercase alphanumeric only');
      return;
    }

    if (formData.admin_password.length < 8) {
      toast.error('Admin password must be at least 8 characters');
      return;
    }

    setLoading(true);

    try {
      const data = await api.post<CreateSchoolResponse>(
        '/api/superadmin/schools/create',
        formData
      );

      if (data.success) {
        setCreatedSchool(data.school);
        setSuccess(true);
        toast.success('School created successfully!');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create school');
    } finally {
      setLoading(false);
    }
  };

  if (success && createdSchool) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-xl p-8 border border-gray-200 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">School Created Successfully!</h2>
          <p className="text-gray-600 mb-6">The new school has been set up and is ready to use.</p>

          <div className="bg-brandtint50 rounded-lg p-6 mb-6 text-left">
            <h3 className="font-semibold text-gray-900 mb-4">School Details</h3>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Name:</span>
                <span className="font-semibold">{createdSchool.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Code:</span>
                <span className="font-mono font-semibold">{createdSchool.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Subdomain:</span>
                <span className="font-semibold">{createdSchool.subdomain}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Domain:</span>
                <span className="font-mono text-xs">{createdSchool.domain}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Schema:</span>
                <span className="font-mono text-xs">{createdSchool.schema_name}</span>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button
              onClick={() => {
                setSuccess(false);
                setCreatedSchool(null);
                setFormData({
                  name: '',
                  code: '',
                  subdomain: '',
                  is_group: false,
                  is_multi_branch: false,
                  plan: 'trial',
                  max_students: 500,
                  max_staff: 50,
                  storage_limit_gb: 10,
                  admin_email: '',
                  admin_password: '',
                  admin_first_name: '',
                  admin_last_name: '',
                });
              }}
              variant="outline"
              className="flex-1"
            >
              Create Another
            </Button>
            <Button
              onClick={() => router.push('/schools')}
              className="flex-1 bg-school-primary-violet hover:bg-school-primary-blue"
            >
              View All Schools
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/schools">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Create New School</h1>
          <p className="text-gray-600 mt-1">Add a new school to the platform</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-8 border border-gray-200 space-y-8">
        {/* School Information */}
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brandtint600" />
            School Information
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <Label htmlFor="name">School Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Angaza Academy"
                required
              />
            </div>
            <div>
              <Label htmlFor="code">School Code *</Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) => handleChange('code', e.target.value.toLowerCase())}
                placeholder="angaza"
                required
                pattern="[a-z0-9]+"
              />
              <p className="text-xs text-gray-500 mt-1">Lowercase alphanumeric only</p>
            </div>
            <div>
              <Label htmlFor="subdomain">Subdomain *</Label>
              <Input
                id="subdomain"
                value={formData.subdomain}
                onChange={(e) => handleChange('subdomain', e.target.value.toLowerCase())}
                placeholder="angaza"
                required
                pattern="[a-z0-9]+"
              />
              <p className="text-xs text-gray-500 mt-1">Will be: subdomain.eskolhub.com</p>
            </div>
          </div>
        </div>

        {/* Admin Details */}
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-4">Admin Account</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="admin_first_name">First Name</Label>
              <Input
                id="admin_first_name"
                value={formData.admin_first_name}
                onChange={(e) => handleChange('admin_first_name', e.target.value)}
                placeholder="John"
              />
            </div>
            <div>
              <Label htmlFor="admin_last_name">Last Name</Label>
              <Input
                id="admin_last_name"
                value={formData.admin_last_name}
                onChange={(e) => handleChange('admin_last_name', e.target.value)}
                placeholder="Doe"
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="admin_email">Admin Email *</Label>
              <Input
                id="admin_email"
                type="email"
                value={formData.admin_email}
                onChange={(e) => handleChange('admin_email', e.target.value)}
                placeholder="admin@school.com"
                required
              />
            </div>
            <div className="md:col-span-2">
              <Label htmlFor="admin_password">Admin Password *</Label>
              <Input
                id="admin_password"
                type="password"
                value={formData.admin_password}
                onChange={(e) => handleChange('admin_password', e.target.value)}
                placeholder="Min 8 characters"
                required
                minLength={8}
              />
            </div>
          </div>
        </div>

        {/* Configuration */}
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-4">Configuration</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="plan">Plan</Label>
              <Select value={formData.plan} onValueChange={(value) => handleChange('plan', value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="trial">Trial</SelectItem>
                  <SelectItem value="starter">Starter</SelectItem>
                  <SelectItem value="professional">Professional</SelectItem>
                  <SelectItem value="enterprise">Enterprise</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="max_students">Max Students</Label>
              <Input
                id="max_students"
                type="number"
                value={formData.max_students}
                onChange={(e) => handleChange('max_students', parseInt(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="max_staff">Max Staff</Label>
              <Input
                id="max_staff"
                type="number"
                value={formData.max_staff}
                onChange={(e) => handleChange('max_staff', parseInt(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="storage_limit_gb">Storage Limit (GB)</Label>
              <Input
                id="storage_limit_gb"
                type="number"
                value={formData.storage_limit_gb}
                onChange={(e) => handleChange('storage_limit_gb', parseInt(e.target.value))}
              />
            </div>
          </div>

          <div className="flex gap-4 mt-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_group}
                onChange={(e) => handleChange('is_group', e.target.checked)}
                className="w-4 h-4 rounded border-gray-300"
              />
              <span className="text-sm text-gray-700">Is Group School</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_multi_branch}
                onChange={(e) => handleChange('is_multi_branch', e.target.checked)}
                className="w-4 h-4 rounded border-gray-300"
              />
              <span className="text-sm text-gray-700">Multi-Branch</span>
            </label>
          </div>
        </div>

        {/* Submit */}
        <div className="flex gap-3 pt-4 border-t">
          <Link href="/schools" className="flex-1">
            <Button type="button" variant="outline" className="w-full">
              Cancel
            </Button>
          </Link>
          <Button
            type="submit"
            disabled={loading}
            className="flex-1 bg-school-primary-violet hover:bg-school-primary-blue"
          >
            {loading ? 'Creating School...' : 'Create School'}
          </Button>
        </div>
      </form>
    </div>
  );
}