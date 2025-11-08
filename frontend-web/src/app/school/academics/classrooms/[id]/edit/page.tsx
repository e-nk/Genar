'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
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

interface Teacher {
  id: number;
  first_name: string;
  last_name: string;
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
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  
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
      // TODO: Replace with actual teachers endpoint when available
      // const data = await api.get<{ teachers: Teacher[] }>('/api/school/staff/teachers');
      // setTeachers(data.teachers);
      setTeachers([]); // Placeholder for now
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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading classroom...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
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
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Edit Classroom</h1>
        <p className="text-gray-600">Update classroom information</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-8 border border-gray-200 space-y-6">
        {/* Curriculum Selection */}
        <div>
          <Label htmlFor="curriculum">Curriculum *</Label>
          <select
            id="curriculum"
            value={formData.curriculum}
            onChange={(e) => {
              setFormData({ 
                ...formData, 
                curriculum: e.target.value,
                curriculum_level: '' // Reset level when curriculum changes
              });
            }}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
          <Label htmlFor="curriculum_level">Level *</Label>
          <select
            id="curriculum_level"
            value={formData.curriculum_level}
            onChange={(e) => setFormData({ ...formData, curriculum_level: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
            <p className="text-xs text-gray-500 mt-1">Select a curriculum first</p>
          )}
        </div>

        {/* Classroom Name & Code */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="name">Classroom Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., CBC Grade 1 A"
              required
            />
          </div>

          <div>
            <Label htmlFor="code">Code *</Label>
            <Input
              id="code"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="e.g., CBC-G1A"
              required
              disabled
            />
            <p className="text-xs text-gray-500 mt-1">Code cannot be changed</p>
          </div>
        </div>

        {/* Teacher & Capacity */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="class_teacher">Class Teacher (Optional)</Label>
            <select
              id="class_teacher"
              value={formData.class_teacher}
              onChange={(e) => setFormData({ ...formData, class_teacher: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">No teacher assigned</option>
              {teachers.map(teacher => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.first_name} {teacher.last_name}
                </option>
              ))}
            </select>
            {teachers.length === 0 && (
              <p className="text-xs text-gray-500 mt-1">
                Teachers will be available once the Staff module is implemented
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="capacity">Capacity *</Label>
            <Input
              id="capacity"
              type="number"
              value={formData.capacity}
              onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) })}
              placeholder="40"
              required
              min="1"
            />
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> Once the Students and Staff modules are implemented, you'll be able to add students to this classroom and assign a class teacher from this page.
          </p>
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
            {saving ? 'Saving...' : 'Update Classroom'}
          </Button>
        </div>
      </form>
    </div>
  );
}