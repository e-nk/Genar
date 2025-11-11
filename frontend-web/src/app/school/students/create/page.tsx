'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
// Icons needed for the new design structure
import { ArrowLeft, User, Calendar, Save, BookOpen, Activity } from 'lucide-react'; 
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea'; // Keep Textarea for Health Concerns and Notes
import { toast } from 'sonner';

// --- Interface Definitions (Copied from old version) ---
interface Classroom {
  id: number;
  name: string;
  code: string;
}

const schoolPrimaryPurpleClass = "focus:ring-school-primary-purple";
const selectStyleClasses = `w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 ${schoolPrimaryPurpleClass}`;

export default function CreateStudentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]); 

  // --- RESTORED EXACT STATE FIELDS from old version ---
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
    fetchClassrooms();
  }, []);

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms');
      setClassrooms(data.classes);
    } catch (error) {
      console.error('Failed to load classrooms');
      toast.error('Failed to load available classrooms');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const submitData = {
        ...formData,
        // Ensure current_class is null or a number
        current_class: formData.current_class ? parseInt(formData.current_class) : null,
      };

      // NOTE: Using the exact API path from your new code for consistency
      await api.post('/api/school/students/create', submitData);
      toast.success('Student added successfully');
      router.push('/school/students');
    } catch (error: any) {
      toast.error(error.message || 'Failed to add student');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="space-y-5 max-w-[1000px] mx-auto">
      {/* Back Button - Design maintained */}
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="text-gray-700 hover:text-gray-900 px-0"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Students
      </Button>

      {/* Header - Design maintained */}
      <div className="rounded-lg border overflow-hidden" style={{ borderColor: '#bcd654' }}>
        <div className="p-5" style={{ backgroundColor: '#D0E76A' }}>
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg" style={{ backgroundColor: '#bcd654' }}>
              <User className="w-7 h-7 text-gray-800" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Enroll New Student</h1>
              <p className="text-sm text-gray-700">Enter student information to create a new record</p>
            </div>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-5">
        
        {/* 1. Personal Information */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200" style={{ backgroundColor: '#D0E76A' }}>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <User className="w-4 h-4" />
              Personal Information
            </h3>
          </div>
          <div className="p-5 space-y-4">
            {/* Row 1: Names */}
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
                  className={schoolPrimaryPurpleClass}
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
                  className={schoolPrimaryPurpleClass}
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
                  className={schoolPrimaryPurpleClass}
                />
              </div>
            </div>

            {/* Row 2: DOB, Gender, Religion */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="date_of_birth" className="text-sm font-medium mb-2 flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  Date of Birth <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="date_of_birth"
                  name="date_of_birth"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={handleChange}
                  required
                  className={schoolPrimaryPurpleClass}
                />
              </div>

              <div>
                <Label htmlFor="gender" className="text-sm font-medium mb-2 block">
                  Gender <span className="text-red-500">*</span>
                </Label>
                <select
                  id="gender"
                  name="gender"
                  value={formData.gender}
                  onChange={handleChange}
                  required
                  className={selectStyleClasses}
                >
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <Label htmlFor="religion" className="text-sm font-medium mb-2 block">
                  Religion
                </Label>
                <select
                  id="religion"
                  name="religion"
                  value={formData.religion}
                  onChange={handleChange}
                  className={selectStyleClasses}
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

            {/* Row 3: Birth Cert, Country */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="birth_certificate_number" className="text-sm font-medium mb-2 block">
                  Birth Certificate Number
                </Label>
                <Input
                  id="birth_certificate_number"
                  name="birth_certificate_number"
                  value={formData.birth_certificate_number}
                  onChange={handleChange}
                  placeholder="Enter birth certificate number"
                  className={schoolPrimaryPurpleClass}
                />
              </div>

              <div>
                <Label htmlFor="country" className="text-sm font-medium mb-2 block">
                  Country <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="country"
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                  required
                  placeholder="e.g., Kenya"
                  className={schoolPrimaryPurpleClass}
                />
              </div>
            </div>
            
          </div>
        </div>

        {/* 2. Enrollment/Academic Information (Combined Contact/Enrollment from old form) */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200" style={{ backgroundColor: '#D0E76A' }}>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <BookOpen className="w-4 h-4" />
              Academic Enrollment
            </h3>
          </div>
          <div className="p-5 space-y-4">
            
            {/* Row 1: Admission Number, Admission Date */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="admission_number" className="text-sm font-medium mb-2 block">
                  Admission Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="admission_number"
                  name="admission_number"
                  value={formData.admission_number}
                  onChange={handleChange}
                  required
                  placeholder="e.g., ADM2024001"
                  className={schoolPrimaryPurpleClass}
                />
              </div>

              <div>
                <Label htmlFor="admission_date" className="text-sm font-medium mb-2 block">
                  Admission Date <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="admission_date"
                  name="admission_date"
                  type="date"
                  value={formData.admission_date}
                  onChange={handleChange}
                  required
                  className={schoolPrimaryPurpleClass}
                />
              </div>
            </div>

            {/* Row 2: Current Class, Mode of Learning */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="current_class" className="text-sm font-medium mb-2 block">
                  Current Classroom
                </Label>
                <select
                  id="current_class"
                  name="current_class"
                  value={formData.current_class}
                  onChange={handleChange}
                  className={selectStyleClasses}
                >
                  <option value="">No classroom assigned</option>
                  {classrooms.map(classroom => (
                    <option key={classroom.id} value={classroom.id}>
                      {classroom.name} ({classroom.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="mode_of_learning" className="text-sm font-medium mb-2 block">
                  Mode of Learning <span className="text-red-500">*</span>
                </Label>
                <select
                  id="mode_of_learning"
                  name="mode_of_learning"
                  value={formData.mode_of_learning}
                  onChange={handleChange}
                  required
                  className={selectStyleClasses}
                >
                  <option value="day">Day</option>
                  <option value="boarding">Boarding</option>
                </select>
              </div>
            </div>

            {/* Row 3: Unique Personal ID, Status */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="unique_personal_id" className="text-sm font-medium mb-2 block">
                  Unique Personal ID (e.g., National ID)
                </Label>
                <Input
                  id="unique_personal_id"
                  name="unique_personal_id"
                  value={formData.unique_personal_id}
                  onChange={handleChange}
                  placeholder="National ID, Passport, etc."
                  className={schoolPrimaryPurpleClass}
                />
              </div>

              <div>
                <Label htmlFor="status" className="text-sm font-medium mb-2 block">
                  Status <span className="text-red-500">*</span>
                </Label>
                <select
                  id="status"
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  required
                  className={selectStyleClasses}
                >
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                  <option value="transferred">Transferred</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Additional Information (Health Concerns & Notes) */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-200" style={{ backgroundColor: '#D0E76A' }}>
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              Additional Information
            </h3>
          </div>
          <div className="p-5 space-y-4">
            <div>
              <Label htmlFor="health_concerns" className="text-sm font-medium mb-2 block">
                Health Concerns
              </Label>
              <Textarea
                id="health_concerns"
                name="health_concerns"
                value={formData.health_concerns}
                onChange={handleChange}
                placeholder="Any allergies, medical conditions, or health concerns..."
                rows={3}
                className={`focus:ring-school-primary-purple resize-none`}
              />
            </div>

            <div>
              <Label htmlFor="note" className="text-sm font-medium mb-2 block">
                Notes
              </Label>
              <Textarea
                id="note"
                name="note"
                value={formData.note}
                onChange={handleChange}
                placeholder="Any additional notes about the student..."
                rows={3}
                className={`focus:ring-school-primary-purple resize-none`}
              />
            </div>
          </div>
        </div>

        {/* Actions - Maintained */}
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
                Adding Student...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Add Student
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}