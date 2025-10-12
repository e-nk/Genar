'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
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

export default function CreateClassroomPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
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
    fetchCurricula();
    fetchTeachers();
  }, []);

  useEffect(() => {
    if (formData.curriculum) {
      fetchLevels(formData.curriculum);
    }
  }, [formData.curriculum]);

  const fetchCurricula = async () => {
    try {
      const data = await api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula');
      setCurricula(data.curricula);
    } catch (error) {
      toast.error('Failed to load curricula');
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
    setLoading(true);

    try {
      const submitData = {
        ...formData,
        curriculum: parseInt(formData.curriculum),
        curriculum_level: parseInt(formData.curriculum_level),
        class_teacher: formData.class_teacher ? parseInt(formData.class_teacher) : null,
      };

      await api.post('/api/school/academics/classrooms/create', submitData);
      toast.success('Classroom created successfully');
      router.push('/school/academics/classrooms');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create classroom');
    } finally {
      setLoading(false);
    }
  };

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
          Back to Classrooms
        </Button>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Add New Classroom</h1>
        <p className="text-gray-600">
          Create a new classroom for your students
        </p>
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
            />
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
              <p className="text-xs text-gray-500 mt-1">No teachers available yet</p>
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
            disabled={loading}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            {loading ? 'Creating...' : 'Create Classroom'}
          </Button>
        </div>
      </form>
    </div>
  );
}