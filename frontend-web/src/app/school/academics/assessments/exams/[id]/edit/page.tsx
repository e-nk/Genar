'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Plus, X, Info } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface Classroom {
  id: number;
  name: string;
  code: string;
  curriculum: number;
  curriculum_name: string;
}

interface Curriculum {
  id: number;
  name: string;
  code: string;
}

interface AssessmentType {
  id: number;
  name: string;
  abbreviation: string;
}

interface GradingPreset {
  id: number;
  name: string;
  status: string;
  best_pick_count: number;
  subject_count: number;
  preset_subjects: PresetSubject[];
}

interface PresetSubject {
  id: number;
  subject: number;
  subject_name: string;
  subject_code: string;
  priority: number;
}

interface ExamSubject {
  id: number;
  subject: number;
  subject_name: string;
  teacher: number;
  teacher_name: string;
  max_marks: number;
  pass_mark: number;
}

interface Employee {
  id: number;
  full_name: string;
  employee_id: string;
}

export default function EditExamPage() {
  const router = useRouter();
  const params = useParams();
  const examId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form data
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [assessmentTypes, setAssessmentTypes] = useState<AssessmentType[]>([]);
  const [gradingPresets, setGradingPresets] = useState<GradingPreset[]>([]);
  const [teachers, setTeachers] = useState<Employee[]>([]);

  const [examSubjects, setExamSubjects] = useState<ExamSubject[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<GradingPreset | null>(null);
  const [examStatus, setExamStatus] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    classroom: '',
    assessment_type: '',
    grading_preset: '',
    curriculum: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'draft',
  });

  useEffect(() => {
    fetchData();
  }, [examId]);

  useEffect(() => {
    if (formData.curriculum) {
      fetchCurriculumData(formData.curriculum);
    }
  }, [formData.curriculum]);

  useEffect(() => {
    if (formData.grading_preset) {
      const preset = gradingPresets.find(p => p.id === parseInt(formData.grading_preset));
      setSelectedPreset(preset || null);
    }
  }, [formData.grading_preset, gradingPresets]);

  const fetchData = async () => {
    try {
      const [examRes, classroomsRes, curriculaRes, teachersRes] = await Promise.all([
        api.get(`/api/school/assessments/exams/${examId}`),
        api.get<{ classrooms: Classroom[] }>('/api/school/academics/classrooms'),
        api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula'),
        api.get<{ employees: Employee[] }>('/api/school/employees'),
      ]);

      setClassrooms(classroomsRes.classrooms);
      setCurricula(curriculaRes.curricula);
      setTeachers(teachersRes.employees);

      // Set form data from exam
      setFormData({
        name: examRes.name,
        classroom: examRes.classroom.toString(),
        assessment_type: examRes.assessment_type.toString(),
        grading_preset: examRes.grading_preset.toString(),
        curriculum: examRes.curriculum.toString(),
        description: examRes.description || '',
        start_date: examRes.start_date,
        end_date: examRes.end_date,
        status: examRes.status,
      });

      setExamStatus(examRes.status);

      // Set exam subjects
      if (examRes.exam_subjects && examRes.exam_subjects.length > 0) {
        setExamSubjects(examRes.exam_subjects.map((es: any) => ({
          id: es.id,
          subject: es.subject,
          subject_name: es.subject_name,
          teacher: es.teacher,
          teacher_name: es.teacher_name,
          max_marks: es.max_marks,
          pass_mark: es.pass_mark,
        })));
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to load exam');
      router.push('/school/academics/assessments');
    } finally {
      setLoading(false);
    }
  };

  const fetchCurriculumData = async (curriculumId: string) => {
    try {
      const [assessmentTypesRes, gradingPresetsRes] = await Promise.all([
        api.get<{ assessment_types: AssessmentType[] }>(`/api/school/academics/curricula/${curriculumId}/assessment-types`),
        api.get<{ grading_presets: GradingPreset[] }>(`/api/school/academics/curricula/${curriculumId}/grading-presets`),
      ]);

      setAssessmentTypes(assessmentTypesRes.assessment_types);
      setGradingPresets(gradingPresetsRes.grading_presets.filter(p => p.status === 'complete'));
    } catch (error: any) {
      toast.error(error.message || 'Failed to load curriculum data');
    }
  };

  const updateSubject = (index: number, field: keyof ExamSubject, value: number) => {
    const updated = [...examSubjects];
    updated[index] = { ...updated[index], [field]: value };
    setExamSubjects(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Check if exam is published - can't edit subjects after publishing
    if (examStatus === 'published') {
      toast.error('Cannot modify subjects of a published exam. You can only update basic details.');
      return;
    }

    setSaving(true);

    try {
      // Update basic exam info
      await api.patch(`/api/school/assessments/exams/${examId}`, {
        name: formData.name,
        description: formData.description,
        start_date: formData.start_date,
        end_date: formData.end_date,
        status: formData.status,
      });

      toast.success('Exam updated successfully');
      router.push(`/school/academics/assessments/exams/${examId}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update exam');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading exam...</p>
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
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Edit Exam</h1>
        <p className="text-gray-600">Update exam information</p>
      </div>

      {/* Warning for published exams */}
      {examStatus === 'published' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div>
              <p className="font-medium text-yellow-900">Published Exam</p>
              <p className="text-sm text-yellow-700 mt-1">
                This exam has been published. You can only update basic details (name, dates, description). 
                Subject marks and grading cannot be modified.
              </p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Basic Information</h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Exam Name *</Label>
              <input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <Label htmlFor="classroom">Classroom</Label>
              <input
                type="text"
                value={classrooms.find(c => c.id === parseInt(formData.classroom))?.name || ''}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                disabled
              />
              <p className="text-xs text-gray-500 mt-1">Classroom cannot be changed after creation</p>
            </div>

            <div>
              <Label htmlFor="assessment_type">Assessment Type</Label>
              <input
                type="text"
                value={assessmentTypes.find(at => at.id === parseInt(formData.assessment_type))?.name || ''}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                disabled
              />
              <p className="text-xs text-gray-500 mt-1">Assessment type cannot be changed after creation</p>
            </div>

            <div>
              <Label htmlFor="grading_preset">Grading Preset</Label>
              <input
                type="text"
                value={selectedPreset?.name || ''}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50"
                disabled
              />
              <p className="text-xs text-gray-500 mt-1">Grading preset cannot be changed after creation</p>
            </div>

            <div>
              <Label htmlFor="description">Description (Optional)</Label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Exam Schedule */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Exam Schedule</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="start_date">Start Date *</Label>
              <input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <Label htmlFor="end_date">End Date *</Label>
              <input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>
        </div>

        {/* Status */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Exam Status</h2>

          <div>
            <Label htmlFor="status">Status *</Label>
            <select
              id="status"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              disabled={examStatus === 'published'}
            >
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              {examStatus === 'published' && <option value="published">Published</option>}
            </select>
            <p className="text-xs text-gray-500 mt-1">
              Set to "Completed" when all marks are entered, then you can publish the exam.
            </p>
          </div>
        </div>

        {/* Exam Subjects - Read Only */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Exam Subjects</h2>
          
          <p className="text-sm text-gray-600 mb-4">
            Subjects are configured during exam creation and cannot be modified. 
            You can update teacher assignments below.
          </p>

          <div className="space-y-4">
            {examSubjects.map((examSubject, index) => (
              <div key={examSubject.id} className="p-4 border border-gray-200 rounded-lg bg-gray-50">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Subject</Label>
                    <div className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-gray-700">
                      {examSubject.subject_name}
                    </div>
                  </div>

                  <div>
                    <Label>Teacher *</Label>
                    <select
                      value={examSubject.teacher}
                      onChange={(e) => updateSubject(index, 'teacher', parseInt(e.target.value))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                      disabled={examStatus === 'published'}
                      required
                    >
                      <option value={0}>Select teacher...</option>
                      {teachers.map((teacher) => (
                        <option key={teacher.id} value={teacher.id}>
                          {teacher.full_name} ({teacher.employee_id})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <Label>Max Marks</Label>
                    <div className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-gray-700">
                      {examSubject.max_marks}
                    </div>
                  </div>

                  <div>
                    <Label>Pass Mark</Label>
                    <div className="px-3 py-2 bg-white border border-gray-200 rounded-lg text-gray-700">
                      {examSubject.pass_mark}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}