'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function EditParentPage() {
  const router = useRouter();
  const params = useParams();
  const parentId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    gender: '',
    email: '',
    phone_number: '',
    alternative_phone: '',
    address: '',
    occupation: '',
  });

  useEffect(() => {
    fetchParent();
  }, [parentId]);

  const fetchParent = async () => {
    try {
      const data = await api.get<any>(`/api/school/parents/${parentId}`);
      setFormData({
        first_name: data.first_name || '',
        middle_name: data.middle_name || '',
        last_name: data.last_name || '',
        gender: data.gender || '',
        email: data.email || '',
        phone_number: data.phone_number || '',
        alternative_phone: data.alternative_phone || '',
        address: data.address || '',
        occupation: data.occupation || '',
      });
    } catch (error) {
      toast.error('Failed to load parent');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await api.patch(`/api/school/parents/${parentId}`, formData);
      toast.success('Parent updated successfully');
      router.push(`/school/parents/${parentId}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update parent');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading parent...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1200px] mx-auto">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.back()}
        size="sm"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      {/* Compact Header */}
      <div 
        className="rounded-lg border overflow-hidden"
        style={{ borderColor: '#bcd654' }}
      >
        <div 
          className="p-5"
          style={{ backgroundColor: '#D0E76A' }}
        >
          <h1 className="text-xl font-bold text-gray-900">Edit Parent / Guardian</h1>
          <p className="text-sm text-gray-700 mt-1">Update parent or guardian information</p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
        {/* Personal Information */}
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-200">
            Personal Information
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="first_name" className="text-sm font-medium text-gray-700 mb-1 block">
                First Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="first_name"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                required
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div>
              <Label htmlFor="middle_name" className="text-sm font-medium text-gray-700 mb-1 block">
                Middle Name
              </Label>
              <Input
                id="middle_name"
                value={formData.middle_name}
                onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div>
              <Label htmlFor="last_name" className="text-sm font-medium text-gray-700 mb-1 block">
                Last Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="last_name"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                required
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div>
              <Label htmlFor="gender" className="text-sm font-medium text-gray-700 mb-1 block">
                Gender <span className="text-red-500">*</span>
              </Label>
              <select
                id="gender"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple text-sm"
                required
              >
                <option value="">Select gender...</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-200">
            Contact Information
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="phone_number" className="text-sm font-medium text-gray-700 mb-1 block">
                Phone Number <span className="text-red-500">*</span>
              </Label>
              <Input
                id="phone_number"
                type="tel"
                value={formData.phone_number}
                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                placeholder="+254..."
                required
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div>
              <Label htmlFor="alternative_phone" className="text-sm font-medium text-gray-700 mb-1 block">
                Alternative Phone
              </Label>
              <Input
                id="alternative_phone"
                type="tel"
                value={formData.alternative_phone}
                onChange={(e) => setFormData({ ...formData, alternative_phone: e.target.value })}
                placeholder="+254..."
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="email" className="text-sm font-medium text-gray-700 mb-1 block">
                Email
              </Label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="parent@example.com"
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="address" className="text-sm font-medium text-gray-700 mb-1 block">
                Address
              </Label>
              <textarea
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple text-sm"
                placeholder="Full address..."
              />
            </div>
          </div>
        </div>

        {/* Professional Information */}
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-200">
            Professional Information
          </h2>
          
          <div>
            <Label htmlFor="occupation" className="text-sm font-medium text-gray-700 mb-1 block">
              Occupation
            </Label>
            <Input
              id="occupation"
              value={formData.occupation}
              onChange={(e) => setFormData({ ...formData, occupation: e.target.value })}
              placeholder="e.g., Teacher, Engineer, Business Owner"
              className="focus:ring-school-primary-purple"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            size="sm"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving}
            size="sm"
            className="bg-school-primary-purple hover:bg-school-primary-purple/90"
          >
            {saving ? 'Updating...' : 'Update Parent'}
          </Button>
        </div>
      </form>
    </div>
  );
}