'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Info, BookOpen, AlertTriangle } from 'lucide-react';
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
}

interface AssessmentType {
  id: number;
  name: string;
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

export default function EditExamPage() {
  const router = useRouter();
  const params = useParams();
  const examId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [assessmentTypes, setAssessmentTypes] = useState<AssessmentType[]>([]);
  const [examSubjects, setExamSubjects] = useState<ExamSubject[]>([]);
  const [examStatus, setExamStatus] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    classroom: '',
    assessment_type: '',
    description: '',
    start_date: '',
    end_date: '',
    status: 'draft',
  });

  useEffect(() => {
    fetchData();
  }, [examId]);

  const fetchData = async () => {
    try {
      const [examRes, classroomsRes] = await Promise.all([
        api.get(`/api/school/assessments/exams/${examId}`),
        api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms'),
      ]);

      setClassrooms(classroomsRes.classes);
      setExamSubjects(examRes.exam_subjects || []);
      setExamStatus(examRes.status);

      setFormData({
        name: examRes.name,
        classroom: examRes.classroom.toString(),
        assessment_type: examRes.assessment_type.toString(),
        description: examRes.description || '',
        start_date: examRes.start_date,
        end_date: examRes.end_date,
        status: examRes.status,
      });
    } catch (error: any) {
      toast.error(error.message || 'Failed to load exam');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (examStatus === 'published') {
      toast.error('Cannot modify published exam. You can only update basic details.');
      return;
    }

    setSaving(true);

    try {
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
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading exam...</p>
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
            <h1 className="text-2xl font-bold text-gray-900">Edit Exam</h1>
            <p className="text-sm text-gray-700 mt-1">
              Update exam information and settings
            </p>
          </div>
        </div>
      </div>

      {/* Warning for Published Exams */}
      {examStatus === 'published' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
            <div>
              <p className="font-semibold text-yellow-900 text-sm">Published Exam</p>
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
                required
              />
            </div>

            <div>
              <Label className="text-sm font-medium text-gray-700 mb-2 block">
                Classroom
              </Label>
              <Input
                type="text"
                value={classrooms.find(c => c.id === parseInt(formData.classroom))?.name || ''}
                disabled
                className="bg-gray-50"
              />
              <p className="text-xs text-gray-500 mt-1">Classroom cannot be changed</p>
            </div>

            <div>
              <Label className="text-sm font-medium text-gray-700 mb-2 block">
                Assessment Type
              </Label>
              <Input
                type="text"
                value={assessmentTypes.find(at => at.id === parseInt(formData.assessment_type))?.name || ''}
                disabled
                className="bg-gray-50"
              />
              <p className="text-xs text-gray-500 mt-1">Type cannot be changed</p>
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
                placeholder="Optional description or notes..."
                rows={3}
              />
            </div>
          </div>
        </div>

        {/* Exam Status */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-5">
          <h2 className="text-lg font-bold text-gray-900">Exam Status</h2>

          <div>
            <Label htmlFor="status" className="text-sm font-medium text-gray-700 mb-2 block">
              Status *
            </Label>
            <select
              id="status"
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-transparent text-sm"
              disabled={examStatus === 'published'}
            >
              <option value="draft">Draft</option>
              <option value="scheduled">Scheduled</option>
              <option value="ongoing">Ongoing</option>
              <option value="completed">Completed</option>
              {examStatus === 'published' && <option value="published">Published</option>}
            </select>
            <p className="text-xs text-gray-500 mt-2">
              <Info className="w-3 h-3 inline mr-1" />
              Set to "Completed" when all marks are entered, then you can publish the exam.
            </p>
          </div>
        </div>

        {/* Exam Subjects - Read Only */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 space-y-5">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Exam Subjects</h2>
            <p className="text-sm text-gray-600 mt-1">
              Subjects are configured during exam creation and cannot be modified.
            </p>
          </div>

          <div className="space-y-3">
            {examSubjects.map((subject, index) => (
              <div key={subject.id} className="p-4 border border-gray-200 rounded-lg bg-gray-50">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Subject</p>
                    <p className="text-sm font-medium text-gray-900">{subject.subject_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Teacher</p>
                    <p className="text-sm font-medium text-gray-900">{subject.teacher_name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Max Marks</p>
                    <p className="text-sm font-medium text-gray-900">{subject.max_marks}</p>
                  </div>
                  <div>
                    <p className="text-xs text-gray-600 mb-1">Pass Mark</p>
                    <p className="text-sm font-medium text-gray-900">{subject.pass_mark}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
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
            {saving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>
      </form>
    </div>
  );
}