'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Search, User } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface Curriculum {
  id: number;
  name: string;
  code: string;
}

interface CurriculumLevel {
  id: number;
  level_number: number;
  abbreviation: string;
  name: string;
}

interface Employee {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  employee_id: string;
  email: string;
}

export default function EditClassroomPage() {
  const router = useRouter();
  const params = useParams();
  const classroomId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [levels, setLevels] = useState<CurriculumLevel[]>([]);
  const [teachers, setTeachers] = useState<Employee[]>([]);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [showTeacherDropdown, setShowTeacherDropdown] = useState(false);
  
  const [formData, setFormData] = useState({
    curriculum: '',
    curriculum_level: '',
    name: '',
    code: '',
    class_teacher: '',
    capacity: 40,
  });

  useEffect(() => {
    fetchClassroom();
    fetchCurricula();
    fetchTeachers();
  }, [classroomId]);

  useEffect(() => {
    if (formData.curriculum) {
      fetchLevels(formData.curriculum);
    }
  }, [formData.curriculum]);

  const fetchClassroom = async () => {
    try {
      const data = await api.get<any>(`/api/school/academics/classrooms/${classroomId}`);
      setFormData({
        curriculum: data.curriculum?.toString() || '',
        curriculum_level: data.curriculum_level?.toString() || '',
        name: data.name || '',
        code: data.code || '',
        class_teacher: data.class_teacher?.toString() || '',
        capacity: data.capacity || 40,
      });
    } catch (error) {
      toast.error('Failed to load classroom');
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const fetchCurricula = async () => {
    try {
      const data = await api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula');
      setCurricula(data.curricula);
    } catch (error) {
      console.error('Failed to load curricula');
    }
  };

  const fetchLevels = async (curriculumId: string) => {
    try {
      const data = await api.get<{ levels: CurriculumLevel[] }>(
        `/api/school/academics/curricula/${curriculumId}/levels`
      );
      setLevels(data.levels);
    } catch (error) {
      console.error('Failed to load levels');
    }
  };

  const fetchTeachers = async () => {
    try {
      const data = await api.get<{ employees: Employee[] }>('/api/school/employees');
      setTeachers(data.employees);
    } catch (error) {
      console.error('Failed to load teachers');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const submitData = {
        ...formData,
        curriculum: parseInt(formData.curriculum),
        curriculum_level: parseInt(formData.curriculum_level),
        class_teacher: formData.class_teacher ? parseInt(formData.class_teacher) : null,
      };

      await api.patch(`/api/school/academics/classrooms/${classroomId}`, submitData);
      toast.success('Classroom updated successfully');
      router.push(`/school/academics/classrooms/${classroomId}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update classroom');
    } finally {
      setSaving(false);
    }
  };

  const filteredTeachers = teachers.filter(teacher => {
    if (!teacherSearch) return true;
    const query = teacherSearch.toLowerCase();
    return (
      teacher.full_name.toLowerCase().includes(query) ||
      teacher.employee_id.toLowerCase().includes(query) ||
      teacher.email.toLowerCase().includes(query)
    );
  });

  const selectedTeacher = teachers.find(t => t.id.toString() === formData.class_teacher);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading classroom...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="text-gray-700 hover:text-gray-900 hover:bg-gray-100 px-2"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Classroom Details
      </Button>

      {/* Header - Lime Green */}
      <div 
        className="rounded-xl p-6 border shadow-sm"
        style={{ 
          backgroundColor: '#D0E76A',
          borderColor: '#bcd654'
        }}
      >
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Edit Classroom</h1>
        <p className="text-gray-800">
          Update classroom information and configuration
        </p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-8 border border-gray-100 shadow-sm space-y-6">
        {/* Curriculum Selection */}
        <div>
          <Label htmlFor="curriculum" className="text-sm font-medium mb-2 block">
            Curriculum <span className="text-red-500">*</span>
          </Label>
          <select
            id="curriculum"
            value={formData.curriculum}
            onChange={(e) => {
              setFormData({ 
                ...formData, 
                curriculum: e.target.value,
                curriculum_level: ''
              });
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
            required
          >
            <option value="">Select curriculum...</option>
            {curricula.map(curriculum => (
              <option key={curriculum.id} value={curriculum.id}>
                {curriculum.name} ({curriculum.code})
              </option>
            ))}
          </select>
        </div>

        {/* Level Selection */}
        <div>
          <Label htmlFor="curriculum_level" className="text-sm font-medium mb-2 block">
            Level <span className="text-red-500">*</span>
          </Label>
          <select
            id="curriculum_level"
            value={formData.curriculum_level}
            onChange={(e) => setFormData({ ...formData, curriculum_level: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
            required
            disabled={!formData.curriculum}
          >
            <option value="">Select level...</option>
            {levels.map(level => (
              <option key={level.id} value={level.id}>
                {level.abbreviation} - {level.name}
              </option>
            ))}
          </select>
          {!formData.curriculum && (
            <p className="text-xs text-gray-500 mt-1.5">Select a curriculum first</p>
          )}
        </div>

        {/* Classroom Name & Code */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="name" className="text-sm font-medium mb-2 block">
              Classroom Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., CBC Grade 1 A"
              required
              className="focus:ring-school-primary-purple"
            />
          </div>

          <div>
            <Label htmlFor="code" className="text-sm font-medium mb-2 block">
              Code <span className="text-red-500">*</span>
            </Label>
            <Input
              id="code"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="e.g., CBC-G1A"
              required
              disabled
              className="bg-gray-50 cursor-not-allowed"
            />
            <p className="text-xs text-gray-500 mt-1.5">Code cannot be changed</p>
          </div>
        </div>

        {/* Teacher & Capacity */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Searchable Teacher Dropdown */}
          <div className="relative">
            <Label htmlFor="class_teacher" className="text-sm font-medium mb-2 block">
              Class Teacher (Optional)
            </Label>
            <div className="relative">
              <div 
                className="w-full px-3 py-2 border border-gray-300 rounded-lg cursor-pointer hover:border-school-primary-purple transition-colors flex items-center justify-between"
                onClick={() => setShowTeacherDropdown(!showTeacherDropdown)}
              >
                {selectedTeacher ? (
                  <span className="text-sm text-gray-900">
                    {selectedTeacher.full_name} ({selectedTeacher.employee_id})
                  </span>
                ) : (
                  <span className="text-sm text-gray-400">Select a teacher...</span>
                )}
                <User className="w-4 h-4 text-gray-400" />
              </div>

              {showTeacherDropdown && (
                <div className="absolute z-50 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-64 overflow-hidden">
                  {/* Search Input */}
                  <div className="p-2 border-b border-gray-200">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={teacherSearch}
                        onChange={(e) => setTeacherSearch(e.target.value)}
                        placeholder="Search by name or employee ID..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  </div>

                  {/* Teacher List */}
                  <div className="max-h-48 overflow-y-auto">
                    <div
                      className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm text-gray-600"
                      onClick={() => {
                        setFormData({ ...formData, class_teacher: '' });
                        setShowTeacherDropdown(false);
                        setTeacherSearch('');
                      }}
                    >
                      No teacher assigned
                    </div>
                    {filteredTeachers.length === 0 ? (
                      <div className="px-3 py-4 text-sm text-gray-500 text-center">
                        No teachers found
                      </div>
                    ) : (
                      filteredTeachers.map(teacher => (
                        <div
                          key={teacher.id}
                          className="px-3 py-2 hover:bg-purple-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                          onClick={() => {
                            setFormData({ ...formData, class_teacher: teacher.id.toString() });
                            setShowTeacherDropdown(false);
                            setTeacherSearch('');
                          }}
                        >
                          <p className="text-sm font-medium text-gray-900">{teacher.full_name}</p>
                          <p className="text-xs text-gray-600">
                            ID: {teacher.employee_id} • {teacher.email}
                          </p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <Label htmlFor="capacity" className="text-sm font-medium mb-2 block">
              Capacity <span className="text-red-500">*</span>
            </Label>
            <Input
              id="capacity"
              type="number"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
              placeholder="40"
              required
              min="1"
              className="focus:ring-school-primary-purple"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-4 pt-4 border-t border-gray-200">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={saving}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="flex-1 bg-school-primary-purple hover:bg-school-primary-purple/90"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Updating...
              </>
            ) : (
              'Update Classroom'
            )}
          </Button>
        </div>
      </form>

      {/* Click outside to close dropdown */}
      {showTeacherDropdown && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => {
            setShowTeacherDropdown(false);
            setTeacherSearch('');
          }}
        />
      )}
    </div>
  );
}