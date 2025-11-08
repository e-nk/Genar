'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, X, Info, BookOpen } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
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

interface Subject {
  id: number;
  name: string;
  code: string;
}

interface Employee {
  id: number;
  full_name: string;
  employee_id: string;
}

interface ExamSubject {
  subject_id: number;
  teacher_id: number;
  max_marks: number;
  pass_mark: number;
}

export default function CreateExamPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form data
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [assessmentTypes, setAssessmentTypes] = useState<AssessmentType[]>([]);
  const [gradingPresets, setGradingPresets] = useState<GradingPreset[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Employee[]>([]);
  const [selectedPreset, setSelectedPreset] = useState<GradingPreset | null>(null);

  const [formData, setFormData] = useState({
    name: '',
    classroom: '',
    assessment_type: '',
    grading_preset: '',
    curriculum: '',
    description: '',
    start_date: '',
    end_date: '',
  });

  const [examSubjects, setExamSubjects] = useState<ExamSubject[]>([]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (formData.curriculum) {
      fetchCurriculumData(formData.curriculum);
    }
  }, [formData.curriculum]);

  useEffect(() => {
    if (formData.grading_preset) {
      const preset = gradingPresets.find(p => p.id === parseInt(formData.grading_preset));
      setSelectedPreset(preset || null);
      
      // Auto-populate subjects from preset
      if (preset && preset.preset_subjects) {
        const newSubjects: ExamSubject[] = preset.preset_subjects.map(ps => ({
          subject_id: ps.subject,
          teacher_id: 0,
          max_marks: 100,
          pass_mark: 40,
        }));
        setExamSubjects(newSubjects);
      }
    }
  }, [formData.grading_preset, gradingPresets]);

  const fetchInitialData = async () => {
    try {
      const [classroomsRes, curriculaRes, teachersRes] = await Promise.all([
        api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms'),
        api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula'),
        api.get<{ employees: Employee[] }>('/api/school/employees'),
      ]);

      setClassrooms(classroomsRes.classes);
      setCurricula(curriculaRes.curricula);
      setTeachers(teachersRes.employees);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchCurriculumData = async (curriculumId: string) => {
    try {
      const [typesRes, presetsRes, subjectsRes] = await Promise.all([
        api.get<{ assessment_types: AssessmentType[] }>(`/api/school/academics/curricula/${curriculumId}/assessment-types`),
        api.get<{ grading_presets: GradingPreset[] }>(`/api/school/academics/curricula/${curriculumId}/grading-presets`),
        api.get<{ subjects: Subject[] }>(`/api/school/academics/curricula/${curriculumId}/subjects`),
      ]);

      setAssessmentTypes(typesRes.assessment_types);
      setGradingPresets(presetsRes.grading_presets);
      setSubjects(subjectsRes.subjects);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load curriculum data');
    }
  };

  const handleClassroomChange = (classroomId: string) => {
    const classroom = classrooms.find(c => c.id === parseInt(classroomId));
    if (classroom) {
      setFormData({
        ...formData,
        classroom: classroomId,
        curriculum: classroom.curriculum.toString(),
      });
    }
  };

  const updateExamSubject = (index: number, field: keyof ExamSubject, value: number) => {
    const updated = [...examSubjects];
    updated[index] = { ...updated[index], [field]: value };
    setExamSubjects(updated);
  };

  const removeExamSubject = (index: number) => {
    setExamSubjects(examSubjects.filter((_, i) => i !== index));
  };

  const addExamSubject = () => {
    setExamSubjects([
      ...examSubjects,
      { subject_id: 0, teacher_id: 0, max_marks: 100, pass_mark: 40 }
    ]);
  };

  const getSubjectName = (subjectId: number) => {
    const subject = subjects.find(s => s.id === subjectId);
    return subject ? subject.name : '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.grading_preset) {
      toast.error('Please select a grading preset');
      return;
    }

    if (examSubjects.length === 0) {
      toast.error('Please add at least one subject');
      return;
    }

    if (examSubjects.some(s => s.subject_id === 0 || s.teacher_id === 0)) {
      toast.error('Please complete all subject details');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...formData,
        subjects: examSubjects,
      };

      const response = await api.post('/api/school/assessments/exams/create', payload);
      toast.success('Exam created successfully');
      router.push(`/school/academics/assessments/exams/${response.exam.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create exam');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="hover:bg-gray-100"
        size="sm"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      {/* Lime Green Header */}
      <div 
        className="rounded-xl p-6 border"
        style={{ backgroundColor: '#D0E76A', borderColor: '#bcd654' }}
      >
        <div className="flex items-center gap-3">
          <div 
            className="p-3 rounded-lg"
            style={{ backgroundColor: '#bcd654' }}
          >
            <BookOpen className="w-7 h-7 text-gray-800" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Create New Exam</h1>
            <p className="text-sm text-gray-700 mt-1">
              Set up a new examination for your students
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-5">
          <h2 className="text-lg font-bold text-gray-900">Basic Information</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="md:col-span-2">
              <Label htmlFor="name" className="text-sm font-medium text-gray-700 mb-2 block">
                Exam Name *
              </Label>
              <Input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Grade 6 End of Year Exam 2025"
                required
              />
            </div>

            <div>
              <Label htmlFor="classroom" className="text-sm font-medium text-gray-700 mb-2 block">
                Classroom *
              </Label>
              <select
                id="classroom"
                value={formData.classroom}
                onChange={(e) => handleClassroomChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-transparent text-sm"
                required
              >
                <option value="">Select classroom...</option>
                {classrooms.map(classroom => (
                  <option key={classroom.id} value={classroom.id}>
                    {classroom.name} ({classroom.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="curriculum" className="text-sm font-medium text-gray-700 mb-2 block">
                Curriculum *
              </Label>
              <select
                id="curriculum"
                value={formData.curriculum}
                onChange={(e) => setFormData({ ...formData, curriculum: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-transparent text-sm"
                required
                disabled={!!formData.classroom}
              >
                <option value="">Select curriculum...</option>
                {curricula.map(curriculum => (
                  <option key={curriculum.id} value={curriculum.id}>
                    {curriculum.name}
                  </option>
                ))}
              </select>
              {formData.classroom && (
                <p className="text-xs text-gray-500 mt-1">
                  Auto-selected from classroom
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="assessment_type" className="text-sm font-medium text-gray-700 mb-2 block">
                Assessment Type *
              </Label>
              <select
                id="assessment_type"
                value={formData.assessment_type}
                onChange={(e) => setFormData({ ...formData, assessment_type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-transparent text-sm"
                required
                disabled={!formData.curriculum}
              >
                <option value="">Select type...</option>
                {assessmentTypes.map(type => (
                  <option key={type.id} value={type.id}>
                    {type.name} ({type.abbreviation})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="grading_preset" className="text-sm font-medium text-gray-700 mb-2 block">
                Grading Preset *
              </Label>
              <select
                id="grading_preset"
                value={formData.grading_preset}
                onChange={(e) => setFormData({ ...formData, grading_preset: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-transparent text-sm"
                required
                disabled={!formData.curriculum}
              >
                <option value="">Select grading preset...</option>
                {gradingPresets.map(preset => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name} ({preset.subject_count} subjects)
                  </option>
                ))}
              </select>
              {selectedPreset && (
                <div className="mt-2 p-3 bg-blue-50 rounded-lg border border-blue-100">
                  <p className="text-xs text-blue-700">
                    <Info className="w-3 h-3 inline mr-1" />
                    Best {selectedPreset.best_pick_count} of {selectedPreset.subject_count} subjects will count
                  </p>
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="start_date" className="text-sm font-medium text-gray-700 mb-2 block">
                Start Date *
              </Label>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                required
              />
            </div>

            <div>
              <Label htmlFor="end_date" className="text-sm font-medium text-gray-700 mb-2 block">
                End Date *
              </Label>
              <Input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                required
              />
            </div>

            <div className="md:col-span-2">
              <Label htmlFor="description" className="text-sm font-medium text-gray-700 mb-2 block">
                Description
              </Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description or notes about this exam..."
                rows={3}
              />
            </div>
          </div>
        </div>

        {/* Exam Subjects */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-gray-900">Exam Subjects</h2>
            <Button
              type="button"
              onClick={addExamSubject}
              variant="outline"
              size="sm"
              disabled={!formData.curriculum}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Subject
            </Button>
          </div>

          {examSubjects.length === 0 ? (
            <div className="text-center py-8 border-2 border-dashed border-gray-200 rounded-lg">
              <BookOpen className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <p className="text-sm text-gray-600">
                {formData.grading_preset 
                  ? 'Subjects will be auto-populated from the grading preset'
                  : 'Select a grading preset to add subjects'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {examSubjects.map((examSubject, index) => (
                <div key={index} className="p-4 border border-gray-200 rounded-lg">
                  <div className="flex items-start gap-3">
                    <div className="flex-1 grid grid-cols-1 md:grid-cols-4 gap-3">
                      {/* Subject */}
                      <div>
                        <Label className="text-xs font-medium text-gray-700 mb-1 block">
                          Subject *
                        </Label>
                        <select
                          value={examSubject.subject_id}
                          onChange={(e) => updateExamSubject(index, 'subject_id', parseInt(e.target.value))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                          required
                        >
                          <option value={0}>Select...</option>
                          {subjects.map(subject => (
                            <option key={subject.id} value={subject.id}>
                              {subject.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Teacher */}
                      <div>
                        <Label className="text-xs font-medium text-gray-700 mb-1 block">
                          Teacher *
                        </Label>
                        <select
                          value={examSubject.teacher_id}
                          onChange={(e) => updateExamSubject(index, 'teacher_id', parseInt(e.target.value))}
                          className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                          required
                        >
                          <option value={0}>Select...</option>
                          {teachers.map(teacher => (
                            <option key={teacher.id} value={teacher.id}>
                              {teacher.full_name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Max Marks */}
                      <div>
                        <Label className="text-xs font-medium text-gray-700 mb-1 block">
                          Max Marks *
                        </Label>
                        <Input
                          type="number"
                          value={examSubject.max_marks}
                          onChange={(e) => updateExamSubject(index, 'max_marks', parseInt(e.target.value))}
                          min="1"
                          className="text-sm"
                          required
                        />
                      </div>

                      {/* Pass Mark */}
                      <div>
                        <Label className="text-xs font-medium text-gray-700 mb-1 block">
                          Pass Mark *
                        </Label>
                        <Input
                          type="number"
                          value={examSubject.pass_mark}
                          onChange={(e) => updateExamSubject(index, 'pass_mark', parseInt(e.target.value))}
                          min="1"
                          max={examSubject.max_marks}
                          className="text-sm"
                          required
                        />
                      </div>
                    </div>

                    {/* Remove Button */}
                    <button
                      type="button"
                      onClick={() => removeExamSubject(index)}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors mt-6"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Submit Button */}
        <div className="flex justify-end gap-3">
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
            className="bg-school-primary-purple hover:bg-school-primary-purple/90"
          >
            {saving ? 'Creating...' : 'Create Exam'}
          </Button>
        </div>
      </form>
    </div>
  );
}