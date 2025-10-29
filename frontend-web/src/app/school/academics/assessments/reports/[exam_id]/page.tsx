'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Download, Printer, TrendingUp, Award, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface Subject {
  id: number;
  name: string;
  code: string;
  max_marks: number;
}

interface SubjectScore {
  subject_id: number;
  subject_name: string;
  subject_code: string;
  max_marks: number;
  marks_obtained: number | null;
  grade: string;
  grade_points: number | null;
  remarks: string;
  is_absent: boolean;
}

interface StudentData {
  rank: number;
  student_id: number;
  admission_number: string;
  student_name: string;
  total_marks: number;
  max_marks: number;
  average_percentage: number;
  average_grade: string;
  average_points: number | null;
  subject_scores: SubjectScore[];
  class_teacher_comment: string;
  principal_comment: string;
}

interface ExamInfo {
  id: number;
  name: string;
  classroom: string;
  curriculum: string;
  assessment_type: string | null;
  start_date: string;
  end_date: string;
}

interface ClassReport {
  exam: ExamInfo;
  subjects: Subject[];
  students: StudentData[];
  statistics: {
    total_students: number;
    average_percentage: number;
    highest_percentage: number;
    lowest_percentage: number;
  };
}

export default function ClassReportPage() {
  const router = useRouter();
  const params = useParams();
  const examId = params.exam_id as string;

  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<ClassReport | null>(null);

  useEffect(() => {
    fetchReport();
  }, [examId]);

  const fetchReport = async () => {
    try {
      const data = await api.get<ClassReport>(`/api/school/assessments/exams/${examId}/class-report`);
      setReport(data);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load class report');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading class report...</p>
        </div>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <p className="text-gray-600">No report data available</p>
        </div>
      </div>
    );
  }

  const getGradeColor = (grade: string) => {
    const gradeColors: { [key: string]: string } = {
      'A': 'text-green-600',
      'B+': 'text-blue-600',
      'B': 'text-blue-500',
      'C+': 'text-yellow-600',
      'C': 'text-yellow-500',
      'D+': 'text-orange-600',
      'D': 'text-orange-500',
      'E': 'text-red-600',
    };
    return gradeColors[grade] || 'text-gray-600';
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 print:max-w-full">
      {/* Header - Hide on print */}
      <div className="flex items-center justify-between print:hidden">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.back()}
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{report.exam.name}</h1>
            <p className="text-gray-600">{report.exam.classroom} - Class Report</p>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-2" />
            Print Report
          </Button>
          <Button variant="outline" disabled>
            <Download className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Report Header - Show on print */}
      <div className="hidden print:block bg-white p-8 border-b-2 border-gray-900">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{report.exam.name}</h1>
          <p className="text-lg text-gray-700">{report.exam.classroom}</p>
          <p className="text-sm text-gray-600">{report.exam.curriculum}</p>
          <p className="text-sm text-gray-600 mt-2">
            {new Date(report.exam.start_date).toLocaleDateString()} - {new Date(report.exam.end_date).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:grid-cols-4 print:gap-3">
        <div className="bg-white rounded-xl p-6 border border-gray-200 print:rounded-none">
          <div className="flex items-center gap-3 mb-2">
            <Users className="w-5 h-5 text-blue-600" />
            <p className="text-sm text-gray-600">Total Students</p>
          </div>
          <p className="text-3xl font-bold text-gray-900">{report.statistics.total_students}</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 print:rounded-none">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-5 h-5 text-green-600" />
            <p className="text-sm text-gray-600">Class Average</p>
          </div>
          <p className="text-3xl font-bold text-green-600">{report.statistics.average_percentage.toFixed(1)}%</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 print:rounded-none">
          <div className="flex items-center gap-3 mb-2">
            <Award className="w-5 h-5 text-yellow-600" />
            <p className="text-sm text-gray-600">Highest Score</p>
          </div>
          <p className="text-3xl font-bold text-gray-900">{report.statistics.highest_percentage.toFixed(1)}%</p>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 print:rounded-none">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="w-5 h-5 text-red-600" />
            <p className="text-sm text-gray-600">Lowest Score</p>
          </div>
          <p className="text-3xl font-bold text-gray-900">{report.statistics.lowest_percentage.toFixed(1)}%</p>
        </div>
      </div>

      {/* Class Report Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden print:rounded-none">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-700 print:px-2 print:py-2">Rank</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700 print:px-2 print:py-2">Adm No.</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700 print:px-2 print:py-2">Student Name</th>
                {report.subjects.map((subject) => (
                  <th key={subject.id} className="px-4 py-3 text-center font-semibold text-gray-700 print:px-2 print:py-2">
                    <div>{subject.code}</div>
                    <div className="text-xs text-gray-500 font-normal">/{subject.max_marks}</div>
                  </th>
                ))}
                <th className="px-4 py-3 text-center font-semibold text-gray-700 print:px-2 print:py-2">Total</th>
                <th className="px-4 py-3 text-center font-semibold text-gray-700 print:px-2 print:py-2">Avg %</th>
                <th className="px-4 py-3 text-center font-semibold text-gray-700 print:px-2 print:py-2">Grade</th>
                <th className="px-4 py-3 text-center font-semibold text-gray-700 print:px-2 print:py-2">Points</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {report.students.map((student: StudentData) => (
                <tr key={student.student_id} className="hover:bg-gray-50 print:hover:bg-white">
                  <td className="px-4 py-3 font-semibold text-gray-900 print:px-2 print:py-2">
                    {student.rank}
                  </td>
                  <td className="px-4 py-3 text-gray-600 print:px-2 print:py-2 print:text-xs">
                    {student.admission_number}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900 print:px-2 print:py-2 print:text-xs">
                    {student.student_name}
                  </td>
                  {report.subjects.map((subject) => {
                    const score = student.subject_scores.find(s => s.subject_id === subject.id);
                    return (
                      <td key={subject.id} className="px-4 py-3 text-center print:px-2 print:py-2">
                        {score?.is_absent ? (
                          <span className="text-red-600 text-xs">ABS</span>
                        ) : score?.marks_obtained !== null ? (
                          <div>
                            <div className="font-medium text-gray-900">
                              {score?.marks_obtained?.toFixed(0)}
                            </div>
                            <div className={`text-xs font-semibold ${getGradeColor(score?.grade || '')}`}>
                              {score?.grade}
                            </div>
                          </div>
                        ) : (
                          <span className="text-gray-400 text-xs">-</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-4 py-3 text-center font-semibold text-gray-900 print:px-2 print:py-2">
                    {student.total_marks.toFixed(0)}/{student.max_marks}
                  </td>
                  <td className="px-4 py-3 text-center font-semibold text-blue-600 print:px-2 print:py-2">
                    {student.average_percentage.toFixed(1)}%
                  </td>
                  <td className={`px-4 py-3 text-center font-bold print:px-2 print:py-2 ${getGradeColor(student.average_grade)}`}>
                    {student.average_grade}
                  </td>
                  <td className="px-4 py-3 text-center text-gray-900 print:px-2 print:py-2">
                    {student.average_points?.toFixed(2) || '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Print Footer */}
      <div className="hidden print:block mt-8 pt-4 border-t border-gray-300">
        <div className="text-center text-sm text-gray-600">
          <p>Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p>
        </div>
      </div>
    </div>
  );
}