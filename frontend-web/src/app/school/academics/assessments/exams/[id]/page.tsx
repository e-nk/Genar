'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft, 
  Edit, 
  Calendar,
  BookOpen, 
  FileText,
  CheckCircle,
  Play,
  Award
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { useConfirm } from '@/components/ui/confirm-dialog';

interface Exam {
  id: number;
  name: string;
  description: string;
  classroom_name: string;
  classroom_code: string;
  term_name: string;
  exam_type_name: string;
  curriculum_name: string;
  start_date: string;
  end_date: string;
  total_marks: number;
  pass_mark: number;
  status: string;
  created_by_name: string;
  subjects_count: number;
  students_count: number;
  exam_subjects: ExamSubject[];
}

interface ExamSubject {
  id: number;
  subject_name: string;
  subject_code: string;
  teacher_name: string;
  max_marks: number;
  pass_mark: number;
  marks_submitted: boolean;
  results_count: number;
  submission_status: number;
}

export default function ExamDetailPage() {
  const router = useRouter();
  const params = useParams();
  const examId = params.id as string;
  const confirm = useConfirm();

  const [exam, setExam] = useState<Exam | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchExam();
  }, [examId]);

  const fetchExam = async () => {
    try {
      const data = await api.get<Exam>(`/api/school/assessments/exams/${examId}`);
      setExam(data);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load exam');
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    const confirmed = await confirm({
      title: 'Publish Exam',
      message: 'Are you sure you want to publish this exam? Students and parents will be able to view results.',
      confirmText: 'Publish',
      variant: 'info',
    });
    if (!confirmed) return;

    try {
      await api.post(`/api/school/assessments/exams/${examId}/publish`);
      toast.success('Exam published successfully!');
      fetchExam();
    } catch (error: any) {
      toast.error(error.message || 'Failed to publish exam');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-700';
      case 'scheduled':
        return 'bg-blue-100 text-blue-700';
      case 'ongoing':
        return 'bg-yellow-100 text-yellow-700';
      case 'completed':
        return 'bg-green-100 text-green-700';
      case 'published':
        return 'bg-purple-100 text-purple-700';
      default:
        return 'bg-gray-100 text-gray-700';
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

  if (!exam) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Exam not found</p>
        <Button 
          onClick={() => router.back()} 
          className="mt-4 bg-school-primary-purple hover:bg-school-primary-purple/90"
        >
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1600px]">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.push('/school/academics/assessments')}
        className="hover:bg-gray-100"
        size="sm"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Assessments
      </Button>

      {/* Compact Header with All Details */}
      <div 
        className="rounded-lg border overflow-hidden"
        style={{ borderColor: '#bcd654' }}
      >
        {/* Top Section - Title & Actions */}
        <div 
          className="p-5"
          style={{ backgroundColor: '#D0E76A' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div 
                className="p-2 rounded-lg"
                style={{ backgroundColor: '#bcd654' }}
              >
                <FileText className="w-6 h-6 text-gray-800" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{exam.name}</h1>
                <div className="flex items-center gap-2 text-sm text-gray-700 mt-1">
                  <span>{exam.classroom_name}</span>
                  <span>•</span>
                  <span>{exam.term_name}</span>
                  <span>•</span>
                  <span>{exam.exam_type_name}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className={`inline-flex items-center px-3 py-1 rounded text-xs font-semibold capitalize ${getStatusColor(exam.status)}`}>
                {exam.status}
              </span>
              <Button
                onClick={() => router.push(`/school/academics/assessments/exams/${examId}/edit`)}
                variant="outline"
                size="sm"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
              {exam.status === 'completed' && (
                <Button
                  onClick={handlePublish}
                  size="sm"
                  className="bg-school-primary-purple hover:bg-school-primary-purple/90"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Publish
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Stats Bar */}
        <div 
          className="grid grid-cols-4 bg-white border-t"
          style={{ borderColor: '#bcd654' }}
        >
          <div className="text-center p-4 border-r border-gray-200">
            <p className="text-2xl font-bold text-gray-900">{exam.subjects_count}</p>
            <p className="text-xs text-gray-600 mt-1">Subjects</p>
          </div>
          <div className="text-center p-4 border-r border-gray-200">
            <p className="text-2xl font-bold text-gray-900">{exam.students_count}</p>
            <p className="text-xs text-gray-600 mt-1">Students</p>
          </div>
          <div className="text-center p-4 border-r border-gray-200">
            <p className="text-2xl font-bold text-gray-900">{exam.total_marks}</p>
            <p className="text-xs text-gray-600 mt-1">Total Marks</p>
          </div>
          <div className="text-center p-4">
            <p className="text-2xl font-bold text-gray-900">{exam.pass_mark}</p>
            <p className="text-xs text-gray-600 mt-1">Pass Mark</p>
          </div>
        </div>

        {/* Exam Details (Merged into header) */}
        <div className="bg-white p-5 border-t border-gray-200">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-xs text-gray-600 mb-1">Curriculum</p>
              <p className="text-sm font-medium text-gray-900">{exam.curriculum_name}</p>
            </div>

            <div>
              <p className="text-xs text-gray-600 mb-1">Start Date</p>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-gray-500" />
                <p className="text-sm font-medium text-gray-900">
                  {new Date(exam.start_date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs text-gray-600 mb-1">End Date</p>
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-gray-500" />
                <p className="text-sm font-medium text-gray-900">
                  {new Date(exam.end_date).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric'
                  })}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs text-gray-600 mb-1">Created By</p>
              <p className="text-sm font-medium text-gray-900">{exam.created_by_name}</p>
            </div>
          </div>

          {exam.description && (
            <div className="mt-4 pt-4 border-t border-gray-200">
              <p className="text-xs text-gray-600 mb-1">Description</p>
              <p className="text-sm text-gray-900">{exam.description}</p>
            </div>
          )}
        </div>
      </div>

      {/* Exam Subjects */}
      <div className="bg-white rounded-lg border border-gray-200">
        <div className="p-5 border-b border-gray-200">
          <h2 className="text-lg font-bold text-gray-900">Exam Subjects</h2>
        </div>

        <div className="divide-y divide-gray-200">
          {exam.exam_subjects.map((subject) => (
            <div
              key={subject.id}
              className="p-5 hover:bg-gray-50 transition-colors"
            >
              <div className="flex items-center justify-between gap-4">
                {/* Subject Info */}
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <div 
                      className="p-2 rounded-lg"
                      style={{ backgroundColor: '#D0E76A' }}
                    >
                      <BookOpen className="w-5 h-5 text-gray-800" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">{subject.subject_name}</h3>
                      <p className="text-xs text-gray-600">{subject.subject_code}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Teacher</p>
                      <p className="text-sm font-medium text-gray-900">{subject.teacher_name}</p>
                    </div>

                    <div>
                      <p className="text-xs text-gray-600 mb-1">Max Marks</p>
                      <div className="flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-green-600" />
                        <p className="text-sm font-medium text-gray-900">{subject.max_marks}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-gray-600 mb-1">Pass Mark</p>
                      <div className="flex items-center gap-1.5">
                        <CheckCircle className="w-3.5 h-3.5 text-yellow-600" />
                        <p className="text-sm font-medium text-gray-900">{subject.pass_mark}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs text-gray-600 mb-1">Submission Status</p>
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2 min-w-[60px]">
                          <div
                            className={`h-2 rounded-full transition-all ${
                              subject.submission_status >= 100
                                ? 'bg-green-500'
                                : subject.submission_status >= 50
                                ? 'bg-yellow-500'
                                : 'bg-red-500'
                            }`}
                            style={{ width: `${subject.submission_status}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-gray-600 min-w-[35px]">
                          {subject.submission_status}%
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Marks Submission Info */}
                  <div className="mt-3 flex items-center gap-2">
                    {subject.marks_submitted ? (
                      <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium bg-green-100 text-green-700">
                        <CheckCircle className="w-3 h-3 mr-1" />
                        Marks Submitted ({subject.results_count} students)
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded text-xs font-medium bg-yellow-100 text-yellow-700">
                        Pending ({subject.results_count} / {exam.students_count} students)
                      </span>
                    )}
                  </div>
                </div>

                {/* Action Button - FIXED ROUTING */}
                <div className="flex-shrink-0">
                  <Button
                    onClick={() => router.push(`/school/academics/assessments/results/${subject.id}`)}
                    size="sm"
                    className="bg-school-primary-purple hover:bg-school-primary-purple/90"
                  >
                    Enter Marks
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}