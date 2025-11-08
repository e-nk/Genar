'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Download, Printer } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import Image from 'next/image';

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

interface SchoolInfo {
  name: string;
  logo: string | null;
  email: string;
  phone: string;
  address: string;
  website: string;
  motto: string;
}

export default function ClassReportPage() {
  const router = useRouter();
  const params = useParams();
  const examId = params.exam_id as string;

  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<ClassReport | null>(null);
  const [schoolInfo, setSchoolInfo] = useState<SchoolInfo | null>(null);

  useEffect(() => {
    fetchData();
  }, [examId]);

  const fetchData = async () => {
    try {
      const [reportData, schoolData] = await Promise.all([
        api.get<ClassReport>(`/api/school/assessments/exams/${examId}/class-report/`),
        api.get<SchoolInfo>('/api/school/settings/school-info'),
      ]);
      
      setReport(reportData);
      setSchoolInfo(schoolData);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load class report');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = async () => {
    try {
      toast.info('Generating PDF...');
      
      // Get the full URL with proper base
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://api.eskolhub.com';
      const url = `${apiUrl}/api/school/assessments/exams/${examId}/export-pdf/`;
      
      // Make the request using fetch with credentials
      const response = await fetch(url, {
        method: 'GET',
        credentials: 'include', // Important: sends cookies
        headers: {
          'Accept': 'application/pdf',
        },
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('PDF Error Response:', errorText);
        throw new Error('PDF export failed');
      }

      const blob = await response.blob();
      const downloadUrl = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `${report?.exam.name.replace(/\s+/g, '_')}_Class_Report.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(downloadUrl);
      document.body.removeChild(a);

      toast.success('PDF exported successfully');
    } catch (error: any) {
      console.error('PDF Export Error:', error);
      toast.error(error.message || 'Failed to export PDF');
    }
  };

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

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading class report...</p>
        </div>
      </div>
    );
  }

  if (!report || !schoolInfo) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <p className="text-gray-600">No report data available</p>
        </div>
      </div>
    );
  }

  // Calculate subject analytics
  const subjectAnalytics = report.subjects.map((subject) => {
    const subjectScores = report.students
      .map(s => s.subject_scores.find(sc => sc.subject_id === subject.id))
      .filter(sc => sc && !sc.is_absent && sc.marks_obtained !== null);
    
    const avgMarks = subjectScores.length > 0
      ? subjectScores.reduce((sum, sc) => sum + (sc!.marks_obtained || 0), 0) / subjectScores.length
      : 0;
    
    const highestMarks = subjectScores.length > 0
      ? Math.max(...subjectScores.map(sc => sc!.marks_obtained || 0))
      : 0;
    
    const lowestMarks = subjectScores.length > 0
      ? Math.min(...subjectScores.map(sc => sc!.marks_obtained || 0))
      : 0;

    return {
      ...subject,
      avgMarks,
      highestMarks,
      lowestMarks,
    };
  });

  return (
    <div className="space-y-6 max-w-[1600px]">
      {/* Header - Hide on print */}
      <div className="print:hidden">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          size="sm"
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>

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
                <h1 className="text-xl font-bold text-gray-900">{report.exam.name}</h1>
                <p className="text-sm text-gray-700 mt-1">{report.exam.classroom} - Class Report</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handlePrint} size="sm">
                  <Printer className="w-4 h-4 mr-2" />
                  Print Report
                </Button>
                <Button 
                  onClick={handleExportPDF}
                  size="sm"
                  className="bg-red-600 hover:bg-red-700 text-white"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export PDF
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Print Header - Only visible when printing */}
      <div className="hidden print:block bg-white mb-6">
        <div className="flex items-start justify-between border-b-2 border-gray-900 pb-4 mb-4">
          <div className="flex items-center gap-4">
            {schoolInfo.logo && (
              <Image
                src={schoolInfo.logo}
                alt={schoolInfo.name}
                width={80}
                height={80}
                className="object-contain"
              />
            )}
            <div>
              <h1 className="text-2xl font-bold text-gray-900 uppercase">{schoolInfo.name}</h1>
              {schoolInfo.motto && (
                <p className="text-sm italic text-gray-600 mt-1">&quot;{schoolInfo.motto}&quot;</p>
              )}
            </div>
          </div>
          <div className="text-right text-sm text-gray-700">
            {schoolInfo.address && <p>{schoolInfo.address}</p>}
            {schoolInfo.phone && <p>Tel: {schoolInfo.phone}</p>}
            {schoolInfo.email && <p>Email: {schoolInfo.email}</p>}
            {schoolInfo.website && <p>{schoolInfo.website}</p>}
          </div>
        </div>

        <div className="text-center mb-4">
          <h2 className="text-xl font-bold text-gray-900 mb-1">{report.exam.name}</h2>
          <p className="text-base text-gray-700">{report.exam.classroom}</p>
          <p className="text-sm text-gray-600">{report.exam.curriculum}</p>
          <p className="text-sm text-gray-600 mt-1">
            {new Date(report.exam.start_date).toLocaleDateString()} - {new Date(report.exam.end_date).toLocaleDateString()}
          </p>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden print:rounded-none print:border-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead style={{ backgroundColor: '#D0E76A' }}>
              <tr>
                <th className="text-left px-4 py-3 font-semibold text-gray-900">Rank</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-900">Adm. No.</th>
                <th className="text-left px-4 py-3 font-semibold text-gray-900">Student Name</th>
                {report.subjects.map((subject) => (
                  <th key={subject.id} className="text-center px-2 py-3 font-semibold text-gray-900">
                    {subject.code}
                  </th>
                ))}
                <th className="text-center px-4 py-3 font-semibold text-gray-900">Total</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-900">Avg</th>
                <th className="text-center px-4 py-3 font-semibold text-gray-900">Grade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {report.students.map((student) => (
                <tr key={student.student_id} className="hover:bg-gray-50">
                  <td className="px-4 py-3 font-bold text-gray-900">{student.rank}</td>
                  <td className="px-4 py-3 text-gray-600">{student.admission_number}</td>
                  <td className="px-4 py-3 font-medium text-gray-900">{student.student_name}</td>
                  {report.subjects.map((subject) => {
                    const score = student.subject_scores.find(s => s.subject_id === subject.id);
                    return (
                      <td key={subject.id} className="px-2 py-3 text-center">
                        {score?.is_absent ? (
                          <span className="text-red-600 text-xs">ABS</span>
                        ) : score?.marks_obtained !== null ? (
                          <div>
                            <p className="font-semibold text-gray-900">{score.marks_obtained}</p>
                            <p className={`text-xs font-medium ${getGradeColor(score.grade)}`}>{score.grade}</p>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-4 py-3 text-center font-bold text-gray-900">
                    {student.total_marks.toFixed(0)} / {student.max_marks}
                  </td>
                  <td className="px-4 py-3 text-center font-bold text-blue-600">
                    {student.average_percentage.toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-center">
                    <span className={`font-bold text-lg ${getGradeColor(student.average_grade)}`}>
                      {student.average_grade}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Statistics & Analytics Section - Shows on both screen and print */}
      <div className="bg-white rounded-lg border border-gray-200 p-6 print:rounded-none print:border-0 print:mt-6">
        <h2 className="text-lg font-bold text-gray-900 mb-6 border-b pb-2">Performance Statistics & Subject Analysis</h2>
        
        {/* Class Statistics */}
        <div className="mb-6">
          <h3 className="text-base font-semibold text-gray-900 mb-3">Class Performance Summary</h3>
          <div className="grid grid-cols-4 gap-6 text-sm">
            <div>
              <p className="text-gray-600">Total Students</p>
              <p className="text-2xl font-bold text-gray-900">{report.statistics.total_students}</p>
            </div>
            <div>
              <p className="text-gray-600">Class Average</p>
              <p className="text-2xl font-bold text-blue-600">{report.statistics.average_percentage.toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-gray-600">Highest Score</p>
              <p className="text-2xl font-bold text-green-600">{report.statistics.highest_percentage.toFixed(1)}%</p>
            </div>
            <div>
              <p className="text-gray-600">Lowest Score</p>
              <p className="text-2xl font-bold text-red-600">{report.statistics.lowest_percentage.toFixed(1)}%</p>
            </div>
          </div>
        </div>

        {/* Subject Analysis */}
        <div className="mb-6">
          <h3 className="text-base font-semibold text-gray-900 mb-3">Subject Performance Analysis</h3>
          <table className="w-full text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="text-left px-4 py-2 font-semibold text-gray-900">Subject</th>
                <th className="text-center px-4 py-2 font-semibold text-gray-900">Max Marks</th>
                <th className="text-center px-4 py-2 font-semibold text-gray-900">Average</th>
                <th className="text-center px-4 py-2 font-semibold text-gray-900">Highest</th>
                <th className="text-center px-4 py-2 font-semibold text-gray-900">Lowest</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {subjectAnalytics.map((subject) => (
                <tr key={subject.id}>
                  <td className="px-4 py-3 font-medium text-gray-900">{subject.name} ({subject.code})</td>
                  <td className="px-4 py-3 text-center text-gray-900">{subject.max_marks}</td>
                  <td className="px-4 py-3 text-center font-bold text-blue-600">{subject.avgMarks.toFixed(1)}</td>
                  <td className="px-4 py-3 text-center font-bold text-green-600">{subject.highestMarks.toFixed(0)}</td>
                  <td className="px-4 py-3 text-center font-bold text-red-600">{subject.lowestMarks.toFixed(0)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Signatures Section */}
        <div className="mt-8 pt-6 border-t border-gray-300">
          <div className="grid grid-cols-2 gap-12">
            <div>
              <div className="border-t border-gray-900 pt-2 mt-16">
                <p className="text-sm font-semibold text-gray-900">Class Teacher</p>
                <p className="text-xs text-gray-600 mt-1">Signature & Date</p>
              </div>
            </div>
            <div>
              <div className="border-t border-gray-900 pt-2 mt-16">
                <p className="text-sm font-semibold text-gray-900">Principal</p>
                <p className="text-xs text-gray-600 mt-1">Signature & Date</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}