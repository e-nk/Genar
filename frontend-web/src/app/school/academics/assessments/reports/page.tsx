'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Download, FileText, TrendingUp, Users, Award,
  Filter, Search, Eye, Edit, Save, X, BarChart3
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface Exam {
  id: number;
  name: string;
  classroom_name: string;
  term_name: string;
}

interface StudentSummary {
  id: number;
  student: number;
  student_name: string;
  student_admission_number: string;
  total_marks_obtained: number;
  total_max_marks: number;
  average_percentage: number;
  average_grade: string;
  average_points: number;
  class_rank: number;
  total_students: number;
  class_teacher_comment: string;
  principal_comment: string;
  days_present: number;
  days_absent: number;
  total_days: number;
  attendance_percentage: number;
}

interface SubjectAnalytics {
  id: number;
  subject_name: string;
  students_count: number;
  students_absent: number;
  highest_marks: number;
  lowest_marks: number;
  average_marks: number;
  pass_count: number;
  fail_count: number;
  pass_percentage: number;
  grade_distribution: { [key: string]: number };
}

export default function ReportsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExam, setSelectedExam] = useState('');
  const [studentSummaries, setStudentSummaries] = useState<StudentSummary[]>([]);
  const [subjectAnalytics, setSubjectAnalytics] = useState<SubjectAnalytics[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingComments, setEditingComments] = useState<{ [key: number]: boolean }>({});
  const [commentData, setCommentData] = useState<{ [key: number]: { class_teacher: string; principal: string } }>({});

  useEffect(() => {
    fetchExams();
  }, []);

  useEffect(() => {
    if (selectedExam) {
      fetchReports();
    }
  }, [selectedExam]);

  const fetchExams = async () => {
		try {
			// Fetch only published exams for reports
			const data = await api.get<{ exams: Exam[] }>('/api/school/assessments/exams?status=published');
			setExams(data.exams);
		} catch (error: any) {
			toast.error(error.message || 'Failed to load exams');
		} finally {
			setLoading(false);
		}
	};

  const fetchReports = async () => {
    setLoading(true);
    try {
      const [summariesRes, analyticsRes] = await Promise.all([
        api.get<{ summaries: StudentSummary[] }>(`/api/school/assessments/exams/${selectedExam}/summaries`),
        api.get<{ analytics: SubjectAnalytics[] }>(`/api/school/assessments/exams/${selectedExam}/analytics`),
      ]);

      setStudentSummaries(summariesRes.summaries);
      setSubjectAnalytics(analyticsRes.analytics);

      // Initialize comment data
      const initialComments: { [key: number]: { class_teacher: string; principal: string } } = {};
      summariesRes.summaries.forEach(summary => {
        initialComments[summary.id] = {
          class_teacher: summary.class_teacher_comment || '',
          principal: summary.principal_comment || '',
        };
      });
      setCommentData(initialComments);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const handleEditComments = (summaryId: number) => {
    setEditingComments({ ...editingComments, [summaryId]: true });
  };

  const handleSaveComments = async (summaryId: number) => {
    try {
      await api.patch(`/api/school/assessments/summaries/${summaryId}`, {
        class_teacher_comment: commentData[summaryId].class_teacher,
        principal_comment: commentData[summaryId].principal,
      });

      toast.success('Comments saved successfully');
      setEditingComments({ ...editingComments, [summaryId]: false });
      fetchReports();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save comments');
    }
  };

  const handleCancelEdit = (summaryId: number) => {
    const summary = studentSummaries.find(s => s.id === summaryId);
    if (summary) {
      setCommentData({
        ...commentData,
        [summaryId]: {
          class_teacher: summary.class_teacher_comment || '',
          principal: summary.principal_comment || '',
        },
      });
    }
    setEditingComments({ ...editingComments, [summaryId]: false });
  };

  const handleExportReports = async (format: 'pdf' | 'excel') => {
    try {
      toast.info(`Exporting reports as ${format.toUpperCase()}...`);
      
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/school/assessments/exams/${selectedExam}/export?format=${format}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
        }
      );

      if (!response.ok) throw new Error('Export failed');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `exam-reports-${selectedExam}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      toast.success('Reports exported successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to export reports');
    }
  };

  const filteredSummaries = studentSummaries.filter(summary =>
    summary.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    summary.student_admission_number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Calculate overall class stats
  const overallStats = {
    totalStudents: studentSummaries.length,
    averagePercentage: studentSummaries.length > 0
      ? (studentSummaries.reduce((sum, s) => sum + s.average_percentage, 0) / studentSummaries.length).toFixed(1)
      : '0.0', // Ensure string type for safety
    highestPercentage: studentSummaries.length > 0
      ? Math.max(...studentSummaries.map(s => s.average_percentage)).toFixed(1)
      : '0.0', // Ensure string type for safety
    lowestPercentage: studentSummaries.length > 0
      ? Math.min(...studentSummaries.map(s => s.average_percentage)).toFixed(1)
      : '0.0', // Ensure string type for safety
  };

  if (loading && !selectedExam) {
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
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Exam Reports</h1>
          <p className="text-gray-600">View comprehensive exam reports and analytics</p>
        </div>

        {selectedExam && (
					<div className="flex gap-3">
						<Button
							onClick={() => router.push(`/school/academics/assessments/reports/${selectedExam}`)}
							className="bg-school-primary-blue hover:bg-school-primary-violet"
						>
							<FileText className="w-4 h-4 mr-2" />
							View Class Report
						</Button>
						<Button
							variant="outline"
							onClick={() => handleExportReports('excel')}
						>
							<Download className="w-4 h-4 mr-2" />
							Export Excel
						</Button>
						<Button
							variant="outline"
							onClick={() => handleExportReports('pdf')}
						>
							<Download className="w-4 h-4 mr-2" />
							Export PDF
						</Button>
					</div>
				)}
      </div>

      {/* Exam Selection */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <Label htmlFor="exam">Select Exam *</Label>
        <select
          id="exam"
          value={selectedExam}
          onChange={(e) => setSelectedExam(e.target.value)}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mt-2"
        >
          <option value="">Choose an exam...</option>
          {exams.map((exam) => (
            <option key={exam.id} value={exam.id}>
              {exam.name} - {exam.classroom_name} ({exam.term_name})
            </option>
          ))}
        </select>
      </div>

      {selectedExam && (
        <>
          {/* Overall Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 rounded-lg">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Total Students</p>
                  <p className="text-2xl font-bold text-gray-900">{overallStats.totalStudents}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-100 rounded-lg">
                  <BarChart3 className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Class Average</p>
                  {/* SAFEGUARD: Overall stats are already strings from toFixed, but use Number() for robust display */}
                  <p className="text-2xl font-bold text-gray-900">{Number(overallStats.averagePercentage).toFixed(1)}%</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 rounded-lg">
                  <TrendingUp className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Highest</p>
                  {/* SAFEGUARD: Overall stats are already strings from toFixed, but use Number() for robust display */}
                  <p className="text-2xl font-bold text-green-600">{Number(overallStats.highestPercentage).toFixed(1)}%</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-red-100 rounded-lg">
                  <Award className="w-6 h-6 text-red-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-600">Lowest</p>
                  {/* SAFEGUARD: Overall stats are already strings from toFixed, but use Number() for robust display */}
                  <p className="text-2xl font-bold text-red-600">{Number(overallStats.lowestPercentage).toFixed(1)}%</p>
                </div>
              </div>
            </div>
          </div>

          {/* Subject Analytics */}
          {subjectAnalytics.length > 0 && (
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Subject Performance Analytics</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {subjectAnalytics.map((subject) => (
                  <div key={subject.id} className="p-4 border border-gray-200 rounded-lg">
                    <h3 className="font-semibold text-gray-900 mb-3">{subject.subject_name}</h3>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Students:</span>
                        <span className="font-medium text-gray-900">{subject.students_count}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Average:</span>
                        {/* FIX 1: Prevent 'toFixed is not a function' error */}
                        <span className="font-medium text-gray-900">
                          {Number(subject.average_marks || 0).toFixed(1)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Highest:</span>
                        <span className="font-medium text-green-600">{subject.highest_marks}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Lowest:</span>
                        <span className="font-medium text-red-600">{subject.lowest_marks}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Pass Rate:</span>
                        {/* FIX 2: Prevent 'toFixed is not a function' error */}
                        <span className="font-medium text-blue-600">
                          {Number(subject.pass_percentage || 0).toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Passed:</span>
                        <span className="font-medium text-gray-900">{subject.pass_count} / {subject.students_count}</span>
                      </div>
                    </div>

                    {/* Grade Distribution */}
                    {Object.keys(subject.grade_distribution).length > 0 && (
                      <div className="mt-4 pt-4 border-t border-gray-200">
                        <p className="text-xs font-semibold text-gray-600 uppercase mb-2">Grade Distribution</p>
                        <div className="flex flex-wrap gap-2">
                          {Object.entries(subject.grade_distribution).map(([grade, count]) => (
                            <span key={grade} className="px-2 py-1 bg-gray-100 rounded text-xs font-medium">
                              {grade}: {count}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Search */}
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search students..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Student Reports */}
          <div className="space-y-4">
            {filteredSummaries.map((summary) => (
              <div key={summary.id} className="bg-white rounded-xl p-6 border border-gray-200">
                {/* Student Header */}
                <div className="flex items-start justify-between mb-6">
                  <div>
                    <h3 className="text-xl font-bold text-gray-900 mb-1">
                      {summary.student_name}
                    </h3>
                    <p className="text-sm text-gray-600">
                      Admission: {summary.student_admission_number}
                    </p>
                  </div>

                  <div className="text-right">
                    <p className="text-sm text-gray-600 mb-1">Rank</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {summary.class_rank} / {summary.total_students}
                    </p>
                  </div>
                </div>

                {/* Performance Stats */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="p-3 bg-blue-50 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Total Marks</p>
                    <p className="text-lg font-bold text-gray-900">
                      {/* NEW FIX: Prevent 'toFixed is not a function' error for total_marks_obtained */}
                      {Number(summary.total_marks_obtained || 0).toFixed(0)} / {summary.total_max_marks}
                    </p>
                  </div>

                  <div className="p-3 bg-purple-50 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Average</p>
                    <p className="text-lg font-bold text-gray-900">
                      {/* SAFEGUARD: Ensure this value is a number */}
                      {Number(summary.average_percentage || 0).toFixed(1)}%
                    </p>
                  </div>

                  <div className="p-3 bg-green-50 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">Grade</p>
                    <p className="text-lg font-bold text-gray-900">
                      {summary.average_grade} ({summary.average_points} pts)
                    </p>
                  </div>
                </div>

                {/* Comments */}
                <div className="space-y-4 pt-4 border-t border-gray-200">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <Label>Class Teacher's Comment</Label>
                      {!editingComments[summary.id] && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleEditComments(summary.id)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                    {editingComments[summary.id] ? (
                      <textarea
                        value={commentData[summary.id]?.class_teacher || ''}
                        onChange={(e) => setCommentData({
                          ...commentData,
                          [summary.id]: {
                            ...commentData[summary.id],
                            class_teacher: e.target.value,
                          },
                        })}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                        placeholder="Enter class teacher's comment..."
                      />
                    ) : (
                      <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg">
                        {summary.class_teacher_comment || 'No comment yet'}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label>Principal's Comment</Label>
                    {editingComments[summary.id] ? (
                      <textarea
                        value={commentData[summary.id]?.principal || ''}
                        onChange={(e) => setCommentData({
                          ...commentData,
                          [summary.id]: {
                            ...commentData[summary.id],
                            principal: e.target.value,
                          },
                        })}
                        rows={2}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 mt-2"
                        placeholder="Enter principal's comment..."
                      />
                    ) : (
                      <p className="text-sm text-gray-700 bg-gray-50 p-3 rounded-lg mt-2">
                        {summary.principal_comment || 'No comment yet'}
                      </p>
                    )}
                  </div>

                  {editingComments[summary.id] && (
                    <div className="flex justify-end gap-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleCancelEdit(summary.id)}
                      >
                        <X className="w-4 h-4 mr-2" />
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => handleSaveComments(summary.id)}
                        className="bg-school-primary-blue hover:bg-school-primary-violet"
                      >
                        <Save className="w-4 h-4 mr-2" />
                        Save Comments
                      </Button>
                    </div>
                  )}
                </div>

                {/* View Full Report Button */}
                <div className="mt-6 pt-4 border-t border-gray-200">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => router.push(`/school/academics/assessments/reports/${summary.student}?exam=${selectedExam}`)}
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    View Full Report Card
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {!selectedExam && !loading && (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Select an Exam</h3>
          <p className="text-gray-600">Choose an exam to view comprehensive reports and analytics</p>
        </div>
      )}
    </div>
  );
}