'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, X } from 'lucide-react';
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

interface Term {
  id: number;
  name: string;
  academic_year_name: string;
  term_number: number;
}

interface AssessmentType {
  id: number;
  name: string;
  abbreviation: string;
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
  const [terms, setTerms] = useState<Term[]>([]);
  const [assessmentTypes, setAssessmentTypes] = useState<AssessmentType[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Employee[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    classroom: '',
    term: '',
    assessment_type: '',
    curriculum: '',
    description: '',
    start_date: '',
    end_date: '',
    total_marks: 100,
    pass_mark: 50,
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

  const fetchInitialData = async () => {
    try {
      const [classroomsRes, curriculaRes, teachersRes] = await Promise.all([
        api.get<{ classrooms: Classroom[] }>('/api/school/academics/classrooms'),
        api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula'),
        api.get<{ employees: Employee[] }>('/api/school/employees'),
      ]);

      setClassrooms(classroomsRes.classrooms);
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
			const [termsRes, assessmentTypesRes, subjectsRes] = await Promise.all([
				// FIXED: Remove trailing slash from query parameter
				api.get<{ terms: Term[] }>(`/api/school/academics/terms?curriculum=${curriculumId}`),
				api.get<{ assessment_types: AssessmentType[] }>(`/api/school/academics/curricula/${curriculumId}/assessment-types`),
				api.get<{ subjects: Subject[] }>(`/api/school/academics/curricula/${curriculumId}/subjects`),
			]);

			setTerms(termsRes.terms);
			setAssessmentTypes(assessmentTypesRes.assessment_types);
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

  const addSubject = () => {
    setExamSubjects([
      ...examSubjects,
      {
        subject_id: 0,
        teacher_id: 0,
        max_marks: 100,
        pass_mark: 40,
      },
    ]);
  };

  const removeSubject = (index: number) => {
    setExamSubjects(examSubjects.filter((_, i) => i !== index));
  };

  const updateSubject = (index: number, field: keyof ExamSubject, value: number) => {
    const updated = [...examSubjects];
    updated[index] = { ...updated[index], [field]: value };
    setExamSubjects(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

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
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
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
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Create New Exam</h1>
        <p className="text-gray-600">Set up a new examination for your students</p>
      </div>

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
                placeholder="e.g., Grade 5 End of Term 1 Exam 2025"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <Label htmlFor="classroom">Classroom *</Label>
              <select
                id="classroom"
                value={formData.classroom}
                onChange={(e) => handleClassroomChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select classroom...</option>
                {classrooms.map((classroom) => (
                  <option key={classroom.id} value={classroom.id}>
                    {classroom.name} ({classroom.code})
                  </option>
                ))}
              </select>
              {formData.classroom && (
                <p className="text-xs text-gray-500 mt-1">
                  Curriculum: {classrooms.find(c => c.id === parseInt(formData.classroom))?.curriculum_name}
                </p>
              )}
            </div>

            {formData.curriculum && (
              <>
                <div>
                  <Label htmlFor="term">Academic Term *</Label>
                  <select
                    id="term"
                    value={formData.term}
                    onChange={(e) => setFormData({ ...formData, term: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select term...</option>
                    {terms.map((term) => (
                      <option key={term.id} value={term.id}>
                        {term.name} - {term.academic_year_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="assessment_type">Assessment Type *</Label>
                  <select
                    id="assessment_type"
                    value={formData.assessment_type}
                    onChange={(e) => setFormData({ ...formData, assessment_type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select assessment type...</option>
                    {assessmentTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name} ({type.abbreviation})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div>
              <Label htmlFor="description">Description (Optional)</Label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Add any additional information about this exam..."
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

        {/* Grading Configuration */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Grading Configuration</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="total_marks">Total Marks *</Label>
              <input
                id="total_marks"
                type="number"
                value={formData.total_marks}
                onChange={(e) => setFormData({ ...formData, total_marks: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <Label htmlFor="pass_mark">Pass Mark *</Label>
              <input
                id="pass_mark"
                type="number"
                value={formData.pass_mark}
                onChange={(e) => setFormData({ ...formData, pass_mark: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>
        </div>

        {/* Subjects */}
        {formData.curriculum && (
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Exam Subjects</h2>
              <Button
                type="button"
                variant="outline"
                onClick={addSubject}
                className="text-blue-600"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Subject
              </Button>
            </div>

            {examSubjects.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                <p className="text-gray-600 mb-4">No subjects added yet</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={addSubject}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add First Subject
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {examSubjects.map((examSubject, index) => (
                  <div key={index} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label>Subject *</Label>
                          <select
                            value={examSubject.subject_id}
                            onChange={(e) => updateSubject(index, 'subject_id', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          >
                            <option value={0}>Select subject...</option>
                            {subjects.map((subject) => (
                              <option key={subject.id} value={subject.id}>
                                {subject.name} ({subject.code})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <Label>Teacher *</Label>
                          <select
                            value={examSubject.teacher_id}
                            onChange={(e) => updateSubject(index, 'teacher_id', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                          <Label>Max Marks *</Label>
                          <input
                            type="number"
                            value={examSubject.max_marks}
                            onChange={(e) => updateSubject(index, 'max_marks', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          />
                        </div>

                        <div>
                          <Label>Pass Mark *</Label>
                          <input
                            type="number"
                            value={examSubject.pass_mark}
                            onChange={(e) => updateSubject(index, 'pass_mark', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeSubject(index)}
                        className="mt-7 p-2 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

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
            disabled={saving || !formData.curriculum}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            {saving ? 'Creating...' : 'Create Exam'}
          </Button>
        </div>
      </form>
    </div>
  );
}