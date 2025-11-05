'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, User, BookOpen, Calendar, Activity, Zap } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
// Assuming A4Container is accessible via absolute path
import A4Container from '@/components/A4Container'; 

// --- Interface Definitions (Unchanged) ---
interface Classroom {
  id: number;
  name: string;
  code: string;
}

// --- Reusable Focus Classes (Based on Violet) ---
const focusClasses = "focus:border-school-primary-violet focus:ring-school-primary-violet focus:ring-2";
const inputClasses = `w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none ${focusClasses}`;
const selectClasses = `w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none ${focusClasses}`;

export default function CreateStudentPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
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

      await api.post('/api/school/students/create', submitData);
      toast.success('Student added successfully');
      router.push('/school/students');
    } catch (error: any) {
      toast.error(error.message || 'Failed to add student');
    } finally {
      setLoading(false);
    }
  };

  return (
    <A4Container className="max-w-4xl space-y-8 py-8">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4 text-school-primary-violet hover:bg-school-primary-brandtint50 px-0"
        >
          <ArrowLeft className="w-5 h-5 mr-2" />
          Back to Students
        </Button>
        <div className="flex items-center gap-4 border-b border-school-primary-brandtint100 pb-3">
            <div className="w-12 h-12 rounded-full bg-school-primary-green/30 text-school-primary-black flex items-center justify-center">
                <User className="w-6 h-6" />
            </div>
            <div>
                <h1 className="text-3xl font-bold text-school-primary-black">Enroll New Student</h1>
                <p className="text-gray-600 mt-1">Fill out the form below to enroll a new student</p>
            </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-8 border border-gray-200 shadow-lg space-y-8">
        
        {/* Personal Information */}
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-school-primary-violet flex items-center border-b border-school-primary-brandtint100 pb-2">
            <User className="w-5 h-5 mr-2" /> Personal Information
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <Label htmlFor="first_name">First Name *</Label>
              <Input
                id="first_name"
                value={formData.first_name}
                onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                required
                className={inputClasses}
              />
            </div>

            <div>
              <Label htmlFor="middle_name">Middle Name</Label>
              <Input
                id="middle_name"
                value={formData.middle_name}
                onChange={(e) => setFormData({ ...formData, middle_name: e.target.value })}
                className={inputClasses}
              />
            </div>

            <div>
              <Label htmlFor="last_name">Last Name *</Label>
              <Input
                id="last_name"
                value={formData.last_name}
                onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                required
                className={inputClasses}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
            <div>
              <Label htmlFor="gender">Gender *</Label>
              <select
                id="gender"
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className={selectClasses}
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
                className={inputClasses}
              />
            </div>

            <div>
              <Label htmlFor="religion">Religion</Label>
              <select
                id="religion"
                value={formData.religion}
                onChange={(e) => setFormData({ ...formData, religion: e.target.value })}
                className={selectClasses}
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

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div>
              <Label htmlFor="birth_certificate_number">Birth Certificate Number</Label>
              <Input
                id="birth_certificate_number"
                value={formData.birth_certificate_number}
                onChange={(e) => setFormData({ ...formData, birth_certificate_number: e.target.value })}
                className={inputClasses}
              />
            </div>

            <div>
              <Label htmlFor="country">Country *</Label>
              <Input
                id="country"
                value={formData.country}
                onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                required
                className={inputClasses}
              />
            </div>
          </div>
        </div>

        {/* Academic Information */}
        <div className="pt-6 border-t border-gray-100 space-y-4">
          <h2 className="text-xl font-bold text-school-primary-violet flex items-center border-b border-school-primary-brandtint100 pb-2">
            <BookOpen className="w-5 h-5 mr-2" /> Academic Enrollment
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="admission_number">Admission Number *</Label>
              <Input
                id="admission_number"
                value={formData.admission_number}
                onChange={(e) => setFormData({ ...formData, admission_number: e.target.value })}
                placeholder="e.g., ADM2024001"
                required
                className={inputClasses}
              />
            </div>

            <div>
              <Label htmlFor="admission_date">Admission Date *</Label>
              <Input
                id="admission_date"
                type="date"
                value={formData.admission_date}
                onChange={(e) => setFormData({ ...formData, admission_date: e.target.value })}
                required
                className={inputClasses}
              />
            </div>

            <div>
              <Label htmlFor="current_class">Current Classroom</Label>
              <select
                id="current_class"
                value={formData.current_class}
                onChange={(e) => setFormData({ ...formData, current_class: e.target.value })}
                className={selectClasses}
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
              <Label htmlFor="mode_of_learning">Mode of Learning *</Label>
              <select
                id="mode_of_learning"
                value={formData.mode_of_learning}
                onChange={(e) => setFormData({ ...formData, mode_of_learning: e.target.value })}
                className={selectClasses}
                required
              >
                <option value="day">Day</option>
                <option value="boarding">Boarding</option>
              </select>
            </div>

            <div>
              <Label htmlFor="unique_personal_id">Unique Personal ID (e.g., National ID)</Label>
              <Input
                id="unique_personal_id"
                value={formData.unique_personal_id}
                onChange={(e) => setFormData({ ...formData, unique_personal_id: e.target.value })}
                placeholder="National ID, Passport, etc."
                className={inputClasses}
              />
            </div>

            <div>
              <Label htmlFor="status">Status *</Label>
              <select
                id="status"
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className={selectClasses}
                required
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="suspended">Suspended</option>
                <option value="transferred">Transferred</option>
              </select>
            </div>
          </div>
        </div>

        {/* Additional Information */}
        <div className="pt-6 border-t border-gray-100 space-y-4">
          <h2 className="text-xl font-bold text-school-primary-violet flex items-center border-b border-school-primary-brandtint100 pb-2">
            <Activity className="w-5 h-5 mr-2" /> Additional Information
          </h2>
          
          <div className="space-y-6">
            <div>
              <Label htmlFor="health_concerns">Health Concerns</Label>
              <textarea
                id="health_concerns"
                value={formData.health_concerns}
                onChange={(e) => setFormData({ ...formData, health_concerns: e.target.value })}
                rows={3}
                className={inputClasses}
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
                className={inputClasses}
                placeholder="Any additional notes about the student..."
              />
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end pt-6 border-t border-gray-100">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={loading}
            // Use school-primary-violet as the main action color
            className="bg-school-primary-violet hover:bg-school-primary-blue transition-colors"
          >
            {loading ? 'Adding Student...' : 'Add Student'}
          </Button>
        </div>
      </form>
    </A4Container>
  );
}