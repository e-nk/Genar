'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface Classroom {
  id: number;
  name: string;
  code: string;
}

export default function EditStudentPage() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);

  const [formData, setFormData] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    gender: '',
    religion: '',
    date_of_birth: '',
    birth_certificate_number: '',
    country: 'Kenya',
    admission_number: '',
    current_class: '',
    admission_date: '',
    mode_of_learning: 'day',
    unique_personal_id: '',
    status: 'active',
    health_concerns: '',
    note: '',
  });

  useEffect(() => {
    fetchStudent();
    fetchClassrooms();
  }, [studentId]);

  const fetchStudent = async () => {
    try {
      const data = await api.get<any>(`/api/school/students/${studentId}`);
      setFormData({
        first_name: data.first_name || '',
        middle_name: data.middle_name || '',
        last_name: data.last_name || '',
        gender: data.gender || '',
        religion: data.religion || '',
        date_of_birth: data.date_of_birth || '',
        birth_certificate_number: data.birth_certificate_number || '',
        country: data.country || 'Kenya',
        admission_number: data.admission_number || '',
        current_class: data.current_class?.toString() || '',
        admission_date: data.admission_date || '',
        mode_of_learning: data.mode_of_learning || 'day',
        unique_personal_id: data.unique_personal_id || '',
        status: data.status || 'active',
        health_concerns: data.health_concerns || '',
        note: data.note || '',
      });
    } catch (error) {
      toast.error('Failed to load student');
    } finally {
      setLoading(false);
    }
  };

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classrooms: Classroom[] }>('/api/school/academics/classrooms');
      setClassrooms(data.classrooms);
    } catch (error) {
      console.error('Failed to load classrooms');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const submitData = {
        ...formData,
        current_class: formData.current_class ? parseInt(formData.current_class) : null,
      };

      await api.patch(`/api/school/students/${studentId}`, submitData);
      toast.success('Student updated successfully');
      router.push(`/school/people/students/${studentId}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update student');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading student...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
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
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Edit Student</h1>
        <p className="text-gray-600">Update student information</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-8 border border-gray-200 space-y-8">
        {/* Personal Information */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">Personal Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <Label htmlFor="first_name">First Name *</Label>
              <Input
                id="first_name"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="middle_name">Middle Name</Label>
              <Input
                id="middle_name"
                value={formData.middle_name}
                onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="last_name">Last Name *</Label>
              <Input
                id="last_name"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
            <div>
              <Label htmlFor="gender">Gender *</Label>
              <select
                id="gender"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select gender...</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <Label htmlFor="date_of_birth">Date of Birth *</Label>
              <Input
                id="date_of_birth"
                type="date"
                value={formData.date_of_birth}
                onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="religion">Religion</Label>
              <select
                id="religion"
                value={formData.religion}
                onChange={(e) => setFormData({ ...formData, religion: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select religion...</option>
                <option value="adventist">Adventist</option>
                <option value="atheist">Atheist</option>
                <option value="catholic">Catholic</option>
                <option value="christian">Christian</option>
                <option value="hindu">Hindu</option>
                <option value="muslim">Muslim</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <div>
              <Label htmlFor="birth_certificate_number">Birth Certificate Number</Label>
              <Input
                id="birth_certificate_number"
                value={formData.birth_certificate_number}
                onChange={(e) => setFormData({ ...formData, birth_certificate_number: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="country">Country *</Label>
              <Input
                id="country"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                required
              />
            </div>
          </div>
        </div>

        {/* Academic Information */}
        <div className="pt-6 border-t border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Academic Information</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="admission_number">Admission Number *</Label>
              <Input
                id="admission_number"
                value={formData.admission_number}
                onChange={(e) => setFormData({ ...formData, admission_number: e.target.value })}
                placeholder="e.g., ADM2024001"
                required
                disabled
              />
              <p className="text-xs text-gray-500 mt-1">Admission number cannot be changed</p>
            </div>

            <div>
              <Label htmlFor="admission_date">Admission Date *</Label>
              <Input
                id="admission_date"
                type="date"
                value={formData.admission_date}
                onChange={(e) => setFormData({ ...formData, admission_date: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="current_class">Current Classroom</Label>
              <select
                id="current_class"
                value={formData.current_class}
                onChange={(e) => setFormData({ ...formData, current_class: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">No classroom assigned</option>
                {classrooms.map(classroom => (
                  <option key={classroom.id} value={classroom.id}>
                    {classroom.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="mode_of_learning">Mode of Learning *</Label>
              <select
                id="mode_of_learning"
                value={formData.mode_of_learning}
                onChange={(e) => setFormData({ ...formData, mode_of_learning: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="day">Day</option>
                <option value="boarding">Boarding</option>
              </select>
            </div>

            <div>
              <Label htmlFor="unique_personal_id">Unique Personal ID</Label>
              <Input
                id="unique_personal_id"
                value={formData.unique_personal_id}
                onChange={(e) => setFormData({ ...formData, unique_personal_id: e.target.value })}
                placeholder="National ID, Passport, etc."
              />
            </div>

            <div>
              <Label htmlFor="status">Status *</Label>
              <select
                id="status"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
                <option value="graduated">Graduated</option>
                <option value="transferred">Transferred</option>
                <option value="alumni">Alumni</option>
                <option value="deceased">Deceased</option>
              </select>
            </div>
          </div>
        </div>

        {/* Additional Information */}
        <div className="pt-6 border-t border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Additional Information</h2>
          
          <div className="space-y-6">
            <div>
              <Label htmlFor="health_concerns">Health Concerns</Label>
              <textarea
                id="health_concerns"
                value={formData.health_concerns}
                onChange={(e) => setFormData({ ...formData, health_concerns: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Any allergies, medical conditions, or health concerns..."
              />
            </div>

            <div>
              <Label htmlFor="note">Notes</Label>
              <textarea
                id="note"
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Any additional notes about the student..."
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end pt-6 border-t border-gray-200">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            {saving ? 'Saving...' : 'Update Student'}
          </Button>
        </div>
      </form>
    </div>
  );
}