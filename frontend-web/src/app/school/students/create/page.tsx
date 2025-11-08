'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, User, Mail, Phone, Calendar, MapPin, Users, Save } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

export default function CreateStudentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    email: '',
    phone: '',
    date_of_birth: '',
    gender: '',
    address: '',
    enrollment_date: '',
    status: 'active',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    medical_info: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post('/api/school/students/create', formData);
      toast.success('Student created successfully');
      router.push('/school/students');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create student');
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
        Back to Students
      </Button>

      {/* Header */}
      <div className="rounded-lg border overflow-hidden" style={{ borderColor: '#bcd654' }}>
        <div className="p-5" style={{ backgroundColor: '#D0E76A' }}>
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg" style={{ backgroundColor: '#bcd654' }}>
              <User className="w-7 h-7 text-gray-800" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Add New Student</h1>
              <p className="text-sm text-gray-700">Enter student information to create a new record</p>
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
              <User className="w-4 h-4" />
              Personal Information
            </h3>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
                <Label htmlFor="middle_name" className="text-sm font-medium mb-2 block">
                  Middle Name
                </Label>
                <Input
                  id="middle_name"
                  name="middle_name"
                  value={formData.middle_name}
                  onChange={handleChange}
                  placeholder="Enter middle name"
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
                <Label htmlFor="date_of_birth" className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Date of Birth
                </Label>
                <Input
                  id="date_of_birth"
                  name="date_of_birth"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={handleChange}
                  className="focus:ring-school-primary-purple"
                />
              </div>

              <div>
                <Label htmlFor="gender" className="text-sm font-medium mb-2 block">
                  Gender
                </Label>
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                >
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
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
                <Label htmlFor="email" className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  Email
                </Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="student@example.com"
                  className="focus:ring-school-primary-purple"
                />
              </div>

              <div>
                <Label htmlFor="phone" className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  Phone Number
                </Label>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+254 700 000 000"
                  className="focus:ring-school-primary-purple"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="address" className="text-sm font-medium mb-2 flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Address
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

        {/* Enrollment Information */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200" style={{ backgroundColor: '#D0E76A' }}>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Calendar className="w-4 h-4" />
              Enrollment Details
            </h3>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="enrollment_date" className="text-sm font-medium mb-2 block">
                  Enrollment Date
                </Label>
                <Input
                  id="enrollment_date"
                  name="enrollment_date"
                  type="date"
                  value={formData.enrollment_date}
                  onChange={handleChange}
                  className="focus:ring-school-primary-purple"
                />
              </div>

              <div>
                <Label htmlFor="status" className="text-sm font-medium mb-2 block">
                  Status
                </Label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Emergency Contact */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200" style={{ backgroundColor: '#D0E76A' }}>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Users className="w-4 h-4" />
              Emergency Contact
            </h3>
          </div>
          <div className="p-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="emergency_contact_name" className="text-sm font-medium mb-2 block">
                  Contact Name
                </Label>
                <Input
                  id="emergency_contact_name"
                  name="emergency_contact_name"
                  value={formData.emergency_contact_name}
                  onChange={handleChange}
                  placeholder="Enter emergency contact name"
                  className="focus:ring-school-primary-purple"
                />
              </div>

              <div>
                <Label htmlFor="emergency_contact_phone" className="text-sm font-medium mb-2 block">
                  Contact Phone
                </Label>
                <Input
                  id="emergency_contact_phone"
                  name="emergency_contact_phone"
                  type="tel"
                  value={formData.emergency_contact_phone}
                  onChange={handleChange}
                  placeholder="+254 700 000 000"
                  className="focus:ring-school-primary-purple"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="medical_info" className="text-sm font-medium mb-2 block">
                Medical Information
              </Label>
              <Textarea
                id="medical_info"
                name="medical_info"
                value={formData.medical_info}
                onChange={handleChange}
                placeholder="Any medical conditions, allergies, or special needs..."
                rows={3}
                className="focus:ring-school-primary-purple resize-none"
              />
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
                Create Student
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}