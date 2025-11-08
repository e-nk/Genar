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
        first_name: data.student.first_name || '',
        middle_name: data.student.middle_name || '',
        last_name: data.student.last_name || '',
        gender: data.student.gender || '',
        religion: data.student.religion || '',
        date_of_birth: data.student.date_of_birth || '',
        birth_certificate_number: data.student.birth_certificate_number || '',
        country: data.student.country || 'Kenya',
        admission_number: data.student.admission_number || '',
        current_class: data.student.current_class?.toString() || '',
        admission_date: data.student.admission_date || '',
        mode_of_learning: data.student.mode_of_learning || 'day',
        unique_personal_id: data.student.unique_personal_id || '',
        status: data.student.status || 'active',
        health_concerns: data.student.health_concerns || '',
        note: data.student.note || '',
      });
    } catch (error) {
      toast.error('Failed to load student');
    } finally {
      setLoading(false);
    }
  };

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms');
      setClassrooms(data.classes);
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
      router.push(`/school/students/${studentId}`);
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
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading student...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1400px] mx-auto">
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
          <h1 className="text-xl font-bold text-gray-900">Edit Student</h1>
          <p className="text-sm text-gray-700 mt-1">Update student information</p>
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

            <div>
              <Label htmlFor="date_of_birth" className="text-sm font-medium text-gray-700 mb-1 block">
                Date of Birth <span className="text-red-500">*</span>
              </Label>
              <Input
                id="date_of_birth"
                type="date"
                value={formData.date_of_birth}
                onChange={(e) => setFormData({ ...formData, date_of_birth: e.target.value })}
                required
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div>
              <Label htmlFor="religion" className="text-sm font-medium text-gray-700 mb-1 block">
                Religion
              </Label>
              <Input
                id="religion"
                value={formData.religion}
                onChange={(e) => setFormData({ ...formData, religion: e.target.value })}
                placeholder="e.g., Christian, Muslim, Hindu"
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div>
              <Label htmlFor="birth_certificate_number" className="text-sm font-medium text-gray-700 mb-1 block">
                Birth Certificate Number
              </Label>
              <Input
                id="birth_certificate_number"
                value={formData.birth_certificate_number}
                onChange={(e) => setFormData({ ...formData, birth_certificate_number: e.target.value })}
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div>
              <Label htmlFor="country" className="text-sm font-medium text-gray-700 mb-1 block">
                Country <span className="text-red-500">*</span>
              </Label>
              <Input
                id="country"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                required
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div>
              <Label htmlFor="unique_personal_id" className="text-sm font-medium text-gray-700 mb-1 block">
                Unique Personal ID
              </Label>
              <Input
                id="unique_personal_id"
                value={formData.unique_personal_id}
                onChange={(e) => setFormData({ ...formData, unique_personal_id: e.target.value })}
                placeholder="National ID or other unique identifier"
                className="focus:ring-school-primary-purple"
              />
            </div>
          </div>
        </div>

        {/* Academic Information */}
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-200">
            Academic Information
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="admission_number" className="text-sm font-medium text-gray-700 mb-1 block">
                Admission Number <span className="text-red-500">*</span>
              </Label>
              <Input
                id="admission_number"
                value={formData.admission_number}
                onChange={(e) => setFormData({ ...formData, admission_number: e.target.value })}
                required
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div>
              <Label htmlFor="admission_date" className="text-sm font-medium text-gray-700 mb-1 block">
                Admission Date <span className="text-red-500">*</span>
              </Label>
              <Input
                id="admission_date"
                type="date"
                value={formData.admission_date}
                onChange={(e) => setFormData({ ...formData, admission_date: e.target.value })}
                required
                className="focus:ring-school-primary-purple"
              />
            </div>

            <div>
              <Label htmlFor="current_class" className="text-sm font-medium text-gray-700 mb-1 block">
                Current Classroom
              </Label>
              <select
                id="current_class"
                value={formData.current_class}
                onChange={(e) => setFormData({ ...formData, current_class: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple text-sm"
              >
                <option value="">Not assigned</option>
                {classrooms.map((classroom) => (
                  <option key={classroom.id} value={classroom.id}>
                    {classroom.name} ({classroom.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="mode_of_learning" className="text-sm font-medium text-gray-700 mb-1 block">
                Mode of Learning <span className="text-red-500">*</span>
              </Label>
              <select
                id="mode_of_learning"
                value={formData.mode_of_learning}
                onChange={(e) => setFormData({ ...formData, mode_of_learning: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple text-sm"
                required
              >
                <option value="day">Day</option>
                <option value="boarding">Boarding</option>
              </select>
            </div>

            <div>
              <Label htmlFor="status" className="text-sm font-medium text-gray-700 mb-1 block">
                Status <span className="text-red-500">*</span>
              </Label>
              <select
                id="status"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple text-sm"
                required
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
                <option value="graduated">Graduated</option>
                <option value="transferred">Transferred</option>
              </select>
            </div>
          </div>
        </div>

        {/* Additional Information */}
        <div>
          <h2 className="text-base font-semibold text-gray-900 mb-4 pb-2 border-b border-gray-200">
            Additional Information
          </h2>
          
          <div className="space-y-4">
            <div>
              <Label htmlFor="health_concerns" className="text-sm font-medium text-gray-700 mb-1 block">
                Health Concerns
              </Label>
              <textarea
                id="health_concerns"
                value={formData.health_concerns}
                onChange={(e) => setFormData({ ...formData, health_concerns: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple text-sm"
                placeholder="Any health issues, allergies, or medical conditions..."
              />
            </div>

            <div>
              <Label htmlFor="note" className="text-sm font-medium text-gray-700 mb-1 block">
                Notes
              </Label>
              <textarea
                id="note"
                value={formData.note}
                onChange={(e) => setFormData({ ...formData, note: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple text-sm"
                placeholder="Additional notes about the student..."
              />
            </div>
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
            {saving ? 'Updating...' : 'Update Student'}
          </Button>
        </div>
      </form>
    </div>
  );
}