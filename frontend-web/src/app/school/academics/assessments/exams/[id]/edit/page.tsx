'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

// --- New Interfaces ---
interface Classroom {
  id: number;
  name: string;
  code: string;
}

interface Curriculum {
  id: number;
  name: string;
}

interface Term {
  id: number;
  name: string;
  academic_year: string;
}

interface AssessmentType {
  id: number;
  name: string;
}

interface Subject {
  id: number;
  name: string;
}

interface Employee {
  id: number;
  full_name: string;
}
interface Exam {
	id: number;
	name: string;
	classroom: Classroom | null;
	curriculum: Curriculum | null;
	term: Term | null;
	assessment_type: AssessmentType | null;
	subject: Subject | null;
	description: string;
	start_date: string;
	end_date: string;
	total_marks: number;
	pass_mark: number;
	status: 'draft' | 'published' | 'archived';
	teacher: Employee | null;
}

export default function EditExamPage() {
  const router = useRouter();
  const params = useParams();
  const examId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // --- New State ---
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [teachers, setTeachers] = useState<Employee[]>([]);
  const [terms, setTerms] = useState<Term[]>([]);
  const [assessmentTypes, setAssessmentTypes] = useState<AssessmentType[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    classroom: '',
    curriculum: '',
    term: '',
    assessment_type: '',
    subject: '',
    description: '',
    start_date: '',
    end_date: '',
    total_marks: 100,
    pass_mark: 50,
    status: 'draft',
    teacher: '',
  });

  // --- Fetch Exam + Base Data ---
  useEffect(() => {
    fetchData();
  }, [examId]);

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

      // Prefill form
      const exam = examRes;
      setFormData({
        name: exam.name,
        classroom: exam.classroom?.toString() || '',
        curriculum: exam.curriculum?.toString() || '',
        term: exam.term?.toString() || '',
        assessment_type: exam.assessment_type?.toString() || '',
        subject: exam.subject?.toString() || '',
        description: exam.description || '',
        start_date: exam.start_date,
        end_date: exam.end_date,
        total_marks: exam.total_marks,
        pass_mark: exam.pass_mark,
        status: exam.status,
        teacher: exam.teacher?.toString() || '',
      });

      // Load curriculum-related data for this exam
      if (exam.curriculum) {
        await handleCurriculumChange(exam.curriculum.toString());
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to load exam');
    } finally {
      setLoading(false);
    }
  };

  // --- Curriculum Change Handler ---
  const handleCurriculumChange = async (curriculumId: string) => {
    setFormData({
      ...formData,
      curriculum: curriculumId,
      term: '',
      assessment_type: '',
      subject: '',
    });

    try {
      const [termsRes, assessmentTypesRes, subjectsRes] = await Promise.all([
        api.get<{ terms: Term[] }>(`/api/school/academics/curricula/${curriculumId}/terms`),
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

  // --- Submit Handler ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await api.patch(`/api/school/assessments/exams/${examId}`, formData);
      toast.success('Exam updated successfully');
      router.push(`/school/academics/assessments/exams/${examId}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update exam');
    } finally {
      setSaving(false);
    }
  };

  // --- Render Loading State ---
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
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </Button>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Edit Exam</h1>
        <p className="text-gray-600">Update exam information</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-4">
          <h2 className="text-xl font-bold mb-4">Basic Information</h2>

          {/* Curriculum Selector */}
          <div>
            <Label htmlFor="curriculum">Curriculum *</Label>
            <select
              id="curriculum"
              value={formData.curriculum}
              onChange={(e) => handleCurriculumChange(e.target.value)}
              className="w-full border rounded-lg px-3 py-2"
              required
            >
              <option value="">Select curriculum...</option>
              {curricula.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>

          {/* Term, Assessment Type, Subject */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="term">Term *</Label>
              <select
                id="term"
                value={formData.term}
                onChange={(e) => setFormData({ ...formData, term: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
                required
              >
                <option value="">Select term...</option>
                {terms.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.academic_year})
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
                className="w-full border rounded-lg px-3 py-2"
                required
              >
                <option value="">Select assessment type...</option>
                {assessmentTypes.map((a) => (
                  <option key={a.id} value={a.id}>{a.name}</option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="subject">Subject *</Label>
              <select
                id="subject"
                value={formData.subject}
                onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
                required
              >
                <option value="">Select subject...</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Classroom + Teacher */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="classroom">Classroom *</Label>
              <select
                id="classroom"
                value={formData.classroom}
                onChange={(e) => setFormData({ ...formData, classroom: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
                required
              >
                <option value="">Select classroom...</option>
                {classrooms.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="teacher">Teacher *</Label>
              <select
                id="teacher"
                value={formData.teacher}
                onChange={(e) => setFormData({ ...formData, teacher: e.target.value })}
                className="w-full border rounded-lg px-3 py-2"
                required
              >
                <option value="">Select teacher...</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.full_name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Schedule + Grading Sections — keep same as before */}
        {/* ... existing code for dates and marks ... */}

        <div className="flex justify-end gap-4">
          <Button type="button" variant="outline" onClick={() => router.back()} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" disabled={saving} className="bg-school-primary-blue hover:bg-school-primary-violet">
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}
