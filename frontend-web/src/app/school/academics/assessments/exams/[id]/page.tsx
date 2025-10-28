'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft, Edit, FileText, Calendar, Award,
  Users, BookOpen, CheckCircle, Clock, Play
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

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
		if (!confirm('Are you sure you want to publish this exam? Students and parents will be able to view results.')) {
			return;
		}

		try {
			const response = await api.post(`/api/school/assessments/exams/${examId}/publish`);
			toast.success('Exam published successfully!');
			fetchExam(); // Refresh data
		} catch (error: any) {
			toast.error(error.message || 'Failed to publish exam');
		}
	};

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      draft: 'bg-gray-100 text-gray-700',
      scheduled: 'bg-blue-100 text-blue-700',
      ongoing: 'bg-yellow-100 text-yellow-700',
      completed: 'bg-green-100 text-green-700',
      published: 'bg-purple-100 text-purple-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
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

  if (!exam) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Exam not found</p>
        <Button onClick={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.push('/school/academics/assessments')}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Assessments
        </Button>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{exam.name}</h1>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span>{exam.classroom_name}</span>
              <span>•</span>
              <span>{exam.term_name}</span>
              <span>•</span>
              <span>{exam.exam_type_name}</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(exam.status)}`}>
              {exam.status}
            </span>
						
            <Button
              variant="outline"
              onClick={() => router.push(`/school/academics/assessments/exams/${examId}/edit`)}
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>
					<div className="flex items-center gap-3">
						{exam.status === 'completed' && (
								<Button
									onClick={handlePublish}
									className="bg-green-600 hover:bg-green-700"
								>
									<CheckCircle className="w-4 h-4 mr-2" />
									Publish Exam
								</Button>
							)}
					</div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <BookOpen className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Subjects</p>
              <p className="text-2xl font-bold text-gray-900">{exam.subjects_count}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Users className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Students</p>
              <p className="text-2xl font-bold text-gray-900">{exam.students_count}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Award className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Total Marks</p>
              <p className="text-2xl font-bold text-gray-900">{exam.total_marks}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-yellow-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">Pass Mark</p>
              <p className="text-2xl font-bold text-gray-900">{exam.pass_mark}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Exam Details */}
      <div className="bg-white rounded-xl p-8 border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Exam Details</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-gray-600 mb-1">Classroom</p>
            <p className="text-base font-medium text-gray-900">
              {exam.classroom_name} ({exam.classroom_code})
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Academic Term</p>
            <p className="text-base font-medium text-gray-900">{exam.term_name}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Exam Type</p>
            <p className="text-base font-medium text-gray-900">{exam.exam_type_name}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Curriculum</p>
            <p className="text-base font-medium text-gray-900">{exam.curriculum_name}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Start Date</p>
            <p className="text-base font-medium text-gray-900">
              {new Date(exam.start_date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">End Date</p>
            <p className="text-base font-medium text-gray-900">
              {new Date(exam.end_date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Created By</p>
            <p className="text-base font-medium text-gray-900">{exam.created_by_name}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Status</p>
            <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(exam.status)}`}>
              {exam.status}
            </span>
          </div>
        </div>

        {exam.description && (
          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-sm text-gray-600 mb-2">Description</p>
            <p className="text-base text-gray-900">{exam.description}</p>
          </div>
        )}
      </div>

      {/* Subjects */}
      <div className="bg-white rounded-xl p-8 border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-6">Exam Subjects</h2>

        <div className="space-y-4">
          {exam.exam_subjects.map((subject) => (
            <div
              key={subject.id}
              className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
            >
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="font-semibold text-gray-900">
                    {subject.subject_name} ({subject.subject_code})
                  </h3>
                  {subject.marks_submitted && (
                    <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                      Submitted
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-6 text-sm text-gray-600">
                  <span>Teacher: {subject.teacher_name}</span>
                  <span>•</span>
                  <span>Max: {subject.max_marks} marks</span>
                  <span>•</span>
                  <span>Pass: {subject.pass_mark} marks</span>
                </div>
                
                {/* Progress Bar */}
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                    <span>Results Entry Progress</span>
                    <span>{subject.submission_status}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${subject.submission_status}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="ml-4">
                <Button
                  size="sm"
                  onClick={() => router.push(`/school/academics/assessments/results/${subject.id}`)}
                  className="bg-school-primary-blue hover:bg-school-primary-violet"
                >
                  <Play className="w-4 h-4 mr-2" />
                  Enter Marks
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}