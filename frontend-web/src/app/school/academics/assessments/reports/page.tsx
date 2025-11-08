'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  FileText, 
  Users, 
  TrendingUp,
  ChevronDown,
  ChevronUp,
  Edit,
  Save,
  X,
  Eye,
  Search
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

interface Exam {
  id: number;
  name: string;
  classroom_name: string;
  term_name: string;
}

interface StudentSummary {
  id: number;
  student_id: number;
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
}

export default function ReportsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [exams, setExams] = useState<Exam[]>([]);
  const [selectedExam, setSelectedExam] = useState('');
  const [studentSummaries, setStudentSummaries] = useState<StudentSummary[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedStudents, setExpandedStudents] = useState<{ [key: number]: boolean }>({});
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
      const data = await api.get<{ summaries: StudentSummary[] }>(`/api/school/assessments/exams/${selectedExam}/summaries`);
      setStudentSummaries(data.summaries);

      const initialComments: { [key: number]: { class_teacher: string; principal: string } } = {};
      data.summaries.forEach(summary => {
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

  const toggleStudentExpand = (summaryId: number) => {
    setExpandedStudents({ ...expandedStudents, [summaryId]: !expandedStudents[summaryId] });
  };

  const filteredSummaries = studentSummaries.filter(summary =>
    summary.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    summary.student_admission_number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const overallStats = {
    totalStudents: studentSummaries.length,
    averagePercentage: studentSummaries.length > 0
      ? (studentSummaries.reduce((sum, s) => sum + Number(s.average_percentage), 0) / studentSummaries.length).toFixed(1)
      : '0.0',
    highestPercentage: studentSummaries.length > 0
      ? Math.max(...studentSummaries.map(s => Number(s.average_percentage))).toFixed(1)
      : '0.0',
    lowestPercentage: studentSummaries.length > 0
      ? Math.min(...studentSummaries.map(s => Number(s.average_percentage))).toFixed(1)
      : '0.0',
  };

  if (loading && !selectedExam) {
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
    <div className="space-y-6 max-w-[1400px]">
      {/* Compact Header */}
      <div 
        className="rounded-lg border overflow-hidden"
        style={{ borderColor: '#bcd654' }}
      >
        <div 
          className="p-5"
          style={{ backgroundColor: '#D0E76A' }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-gray-900">Exam Reports</h1>
              <p className="text-sm text-gray-700 mt-1">View student reports and add comments</p>
            </div>
            {selectedExam && (
              <Button
                onClick={() => router.push(`/school/academics/assessments/reports/${selectedExam}`)}
                size="sm"
                className="bg-school-primary-purple hover:bg-school-primary-purple/90"
              >
                <FileText className="w-4 h-4 mr-2" />
                View Class Report
              </Button>
            )}
          </div>
        </div>

        {/* Exam Selection */}
        <div className="bg-white p-5 border-t border-gray-200">
          <Label htmlFor="exam" className="text-sm font-medium text-gray-700 mb-2 block">Select Exam</Label>
          <select
            id="exam"
            value={selectedExam}
            onChange={(e) => setSelectedExam(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple text-sm"
          >
            <option value="">Choose an exam...</option>
            {exams.map((exam) => (
              <option key={exam.id} value={exam.id}>
                {exam.name} - {exam.classroom_name} ({exam.term_name})
              </option>
            ))}
          </select>
        </div>

        {/* Overall Stats Bar */}
        {selectedExam && (
          <div 
            className="grid grid-cols-4 bg-white border-t"
            style={{ borderColor: '#bcd654' }}
          >
            <div className="text-center p-4 border-r border-gray-200">
              <p className="text-2xl font-bold text-gray-900">{overallStats.totalStudents}</p>
              <p className="text-xs text-gray-600 mt-1">Total Students</p>
            </div>
            <div className="text-center p-4 border-r border-gray-200">
              <p className="text-2xl font-bold text-blue-600">{overallStats.averagePercentage}%</p>
              <p className="text-xs text-gray-600 mt-1">Class Average</p>
            </div>
            <div className="text-center p-4 border-r border-gray-200">
              <p className="text-2xl font-bold text-green-600">{overallStats.highestPercentage}%</p>
              <p className="text-xs text-gray-600 mt-1">Highest</p>
            </div>
            <div className="text-center p-4">
              <p className="text-2xl font-bold text-red-600">{overallStats.lowestPercentage}%</p>
              <p className="text-xs text-gray-600 mt-1">Lowest</p>
            </div>
          </div>
        )}
      </div>

      {/* Student List */}
      {selectedExam && (
        <div className="space-y-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search students by name or admission number..."
              className="pl-10"
            />
          </div>

          {/* Student Cards */}
          <div className="space-y-3">
            {filteredSummaries.map((summary) => (
              <div key={summary.id} className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                {/* Student Summary Row */}
                <div className="p-4">
                  <div className="flex items-center justify-between gap-4">
                    {/* Student Info */}
                    <div className="flex items-center gap-3 flex-1">
                      <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white" style={{ backgroundColor: '#D0E76A', color: '#000' }}>
                        {summary.class_rank}
                      </div>
                      <div className="flex-1">
                        <p className="font-semibold text-gray-900">{summary.student_name}</p>
                        <p className="text-xs text-gray-600">{summary.student_admission_number}</p>
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <p className="text-lg font-bold text-gray-900">{Number(summary.average_percentage).toFixed(1)}%</p>
                        <p className="text-xs text-gray-600">Average</p>
                      </div>
                      <div className="text-center">
                        <p className="text-lg font-bold text-purple-600">{summary.average_grade}</p>
                        <p className="text-xs text-gray-600">Grade</p>
                      </div>
                      <div className="text-center">
                        <p className="text-base font-bold text-gray-900">{Number(summary.total_marks_obtained).toFixed(0)} / {summary.total_max_marks}</p>
                        <p className="text-xs text-gray-600">Marks</p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                      <Button
                        onClick={() => router.push(`/school/academics/assessments/reports/student/${summary.id}`)}
                        size="sm"
                        className="bg-school-primary-purple hover:bg-school-primary-purple/90"
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View Report
                      </Button>
                      <button
                        onClick={() => toggleStudentExpand(summary.id)}
                        className="p-2 hover:bg-gray-100 rounded transition-colors"
                      >
                        {expandedStudents[summary.id] ? (
                          <ChevronUp className="w-5 h-5 text-gray-600" />
                        ) : (
                          <ChevronDown className="w-5 h-5 text-gray-600" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Comments Section */}
                {expandedStudents[summary.id] && (
                  <div className="border-t border-gray-200 bg-gray-50 p-4 space-y-4">
                    {/* Class Teacher Comment */}
                    <div>
                      <div className="flex items-center justify-between mb-2">
                        <Label className="text-sm font-medium text-gray-700">Class Teacher's Comment</Label>
                        {!editingComments[summary.id] && (
                          <Button
                            onClick={() => handleEditComments(summary.id)}
                            variant="ghost"
                            size="sm"
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                        )}
                      </div>
                      {editingComments[summary.id] ? (
                        <Textarea
                          value={commentData[summary.id]?.class_teacher || ''}
                          onChange={(e) => setCommentData({
                            ...commentData,
                            [summary.id]: {
                              ...commentData[summary.id],
                              class_teacher: e.target.value
                            }
                          })}
                          rows={3}
                          placeholder="Enter class teacher's comment..."
                        />
                      ) : (
                        <p className="text-sm text-gray-700 bg-white p-3 rounded border border-gray-200">
                          {summary.class_teacher_comment || 'No comment yet'}
                        </p>
                      )}
                    </div>

                    {/* Principal Comment */}
                    <div>
                      <Label className="text-sm font-medium text-gray-700 mb-2 block">Principal's Comment</Label>
                      {editingComments[summary.id] ? (
                        <Textarea
                          value={commentData[summary.id]?.principal || ''}
                          onChange={(e) => setCommentData({
                            ...commentData,
                            [summary.id]: {
                              ...commentData[summary.id],
                              principal: e.target.value
                            }
                          })}
                          rows={3}
                          placeholder="Enter principal's comment..."
                        />
                      ) : (
                        <p className="text-sm text-gray-700 bg-white p-3 rounded border border-gray-200">
                          {summary.principal_comment || 'No comment yet'}
                        </p>
                      )}
                    </div>

                    {/* Save/Cancel Buttons */}
                    {editingComments[summary.id] && (
                      <div className="flex justify-end gap-2">
                        <Button
                          onClick={() => handleCancelEdit(summary.id)}
                          variant="outline"
                          size="sm"
                        >
                          <X className="w-4 h-4 mr-1" />
                          Cancel
                        </Button>
                        <Button
                          onClick={() => handleSaveComments(summary.id)}
                          size="sm"
                          className="bg-school-primary-purple hover:bg-school-primary-purple/90"
                        >
                          <Save className="w-4 h-4 mr-1" />
                          Save
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}