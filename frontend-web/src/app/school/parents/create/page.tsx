'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Users, Mail, Phone, MapPin, Briefcase, Save } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function CreateParentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    relationship: '',
    occupation: '',
    workplace: '',
    address: '',
    national_id: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post('/api/school/parents/create', formData);
      toast.success('Parent created successfully');
      router.push('/school/parents');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create parent');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="space-y-5 max-w-[1000px] mx-auto">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="text-gray-700 hover:text-gray-900 px-0"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Parents
      </Button>

      {/* Header */}
      <div className="rounded-lg border overflow-hidden" style={{ borderColor: '#bcd654' }}>
        <div className="p-5" style={{ backgroundColor: '#D0E76A' }}>
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg" style={{ backgroundColor: '#bcd654' }}>
              <Users className="w-7 h-7 text-gray-800" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Add New Parent/Guardian</h1>
              <p className="text-sm text-gray-700">Enter parent or guardian information</p>
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Personal Information */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200" style={{ backgroundColor: '#D0E76A' }}>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Personal Information
            </h3>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="first_name" className="text-sm font-medium mb-2 block">
                  First Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="first_name"
                  name="first_name"
                  value={formData.first_name}
                  onChange={handleChange}
                  required
                  placeholder="Enter first name"
                  className="focus:ring-school-primary-purple"
                />
              </div>

              <div>
                <Label htmlFor="last_name" className="text-sm font-medium mb-2 block">
                  Last Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="last_name"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  required
                  placeholder="Enter last name"
                  className="focus:ring-school-primary-purple"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="relationship" className="text-sm font-medium mb-2 block">
                  Relationship <span className="text-red-500">*</span>
                </Label>
                <select
                  id="relationship"
                  name="relationship"
                  value={formData.relationship}
                  onChange={handleChange}
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                >
                  <option value="">Select relationship</option>
                  <option value="father">Father</option>
                  <option value="mother">Mother</option>
                  <option value="guardian">Guardian</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <Label htmlFor="national_id" className="text-sm font-medium mb-2 block">
                  National ID
                </Label>
                <Input
                  id="national_id"
                  name="national_id"
                  value={formData.national_id}
                  onChange={handleChange}
                  placeholder="Enter national ID"
                  className="focus:ring-school-primary-purple"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200" style={{ backgroundColor: '#D0E76A' }}>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Phone className="w-4 h-4" />
              Contact Information
            </h3>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email" className="text-sm font-medium mb-2 block">
                  <span className="flex items-center gap-2">
                    <Mail className="w-4 h-4" />
                    Email
                  </span>
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="parent@example.com"
                  className="focus:ring-school-primary-purple"
                />
              </div>

              <div>
                <Label htmlFor="phone" className="text-sm font-medium mb-2 block">
                  <span className="flex items-center gap-2">
                    <Phone className="w-4 h-4" />
                    Phone Number <span className="text-red-500">*</span>
                  </span>
                </Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                  placeholder="+254 700 000 000"
                  className="focus:ring-school-primary-purple"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="address" className="text-sm font-medium mb-2 block">
                <span className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  Address
                </span>
              </Label>
              <Textarea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Enter full address"
                rows={3}
                className="focus:ring-school-primary-purple resize-none"
              />
            </div>
          </div>
        </div>

        {/* Employment Information */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200" style={{ backgroundColor: '#D0E76A' }}>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Briefcase className="w-4 h-4" />
              Employment Information
            </h3>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="occupation" className="text-sm font-medium mb-2 block">
                  Occupation
                </Label>
                <Input
                  id="occupation"
                  name="occupation"
                  value={formData.occupation}
                  onChange={handleChange}
                  placeholder="e.g., Engineer, Teacher"
                  className="focus:ring-school-primary-purple"
                />
              </div>

              <div>
                <Label htmlFor="workplace" className="text-sm font-medium mb-2 block">
                  Workplace
                </Label>
                <Input
                  id="workplace"
                  name="workplace"
                  value={formData.workplace}
                  onChange={handleChange}
                  placeholder="Enter workplace name"
                  className="focus:ring-school-primary-purple"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="bg-school-primary-purple hover:bg-school-primary-purple/90"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Creating...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Create Parent
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}