'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Download, Printer, TrendingUp, Award, Users } from 'lucide-react';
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
      // Fetch both report and school info in parallel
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
			
			// Use the SAME method as the api helper
			const token = sessionStorage.getItem('auth_token');
			const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'https://api.eskolhub.com';
			
			// Get tenant (subdomain)
			const getTenant = () => {
				const hostname = window.location.hostname;
				if (hostname.includes('.eskolhub.com') && 
						hostname !== 'eskolhub.com' && 
						hostname !== 'www.eskolhub.com' &&
						hostname !== 'api.eskolhub.com') {
					return hostname.split('.')[0];
				}
				return null;
			};
			
			const tenant = getTenant();
			
			if (!token) {
				toast.error('Authentication required. Please login again.');
				router.push('/school/portal');
				return;
			}
			
			const headers: Record<string, string> = {
				'Authorization': `Token ${token}`, // NOT Bearer!
			};
			
			if (tenant) {
				headers['X-Tenant'] = tenant;
			}
			
			const response = await fetch(
				`${apiUrl}/api/school/assessments/exams/${examId}/export-pdf/`,
				{
					method: 'GET',
					credentials: 'include',
					headers,
				}
			);

			if (!response.ok) {
				const errorText = await response.text();
				console.error('PDF Error Response:', errorText);
				throw new Error('PDF export failed');
			}

			const blob = await response.blob();
			const url = window.URL.createObjectURL(blob);
			const a = document.createElement('a');
			a.href = url;
			a.download = `${report?.exam.name.replace(/\s+/g, '_')}_Class_Report.pdf`;
			document.body.appendChild(a);
			a.click();
			window.URL.revokeObjectURL(url);
			document.body.removeChild(a);

			toast.success('PDF exported successfully');
		} catch (error: any) {
			console.error('PDF Export Error:', error);
			toast.error(error.message || 'Failed to export PDF');
		}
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

  if (!report || !schoolInfo) {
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
    <div className="space-y-6">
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
          <Button 
            variant="outline" 
            onClick={handleExportPDF}
            className="bg-red-50 hover:bg-red-100 text-red-700 border-red-200"
          >
            <Download className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Report Content - Shows on print */}
      <div className="print:block">
        {/* School Header - Only on print */}
        <div className="hidden print:block bg-white p-6 mb-6">
          <div className="flex items-start justify-between border-b-2 border-gray-900 pb-4 mb-4">
            {/* School Logo */}
            <div className="flex items-center gap-4">
              {schoolInfo.logo && (
                <div className="relative w-20 h-20">
                  <Image
                    src={schoolInfo.logo}
                    alt={schoolInfo.name}
                    fill
                    className="object-contain"
                  />
                </div>
              )}
              <div>
                <h1 className="text-2xl font-bold text-gray-900 uppercase">{schoolInfo.name}</h1>
                {schoolInfo.motto && (
                  <p className="text-sm italic text-gray-600 mt-1">&quot;{schoolInfo.motto}&quot;</p>
                )}
              </div>
            </div>

            {/* School Contact Info */}
            <div className="text-right text-sm text-gray-700">
              {schoolInfo.address && <p>{schoolInfo.address}</p>}
              {schoolInfo.phone && <p>Tel: {schoolInfo.phone}</p>}
              {schoolInfo.email && <p>Email: {schoolInfo.email}</p>}
              {schoolInfo.website && <p>{schoolInfo.website}</p>}
            </div>
          </div>

          {/* Report Title */}
          <div className="text-center">
            <h2 className="text-xl font-bold text-gray-900 mb-1">{report.exam.name}</h2>
            <p className="text-base text-gray-700">{report.exam.classroom}</p>
            <p className="text-sm text-gray-600">{report.exam.curriculum}</p>
            <p className="text-sm text-gray-600 mt-1">
              {new Date(report.exam.start_date).toLocaleDateString()} - {new Date(report.exam.end_date).toLocaleDateString()}
            </p>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 print:grid-cols-4 print:gap-3">
          <div className="bg-white rounded-xl p-6 border border-gray-200 print:rounded-none print:p-3">
            <div className="flex items-center gap-3 mb-2">
              <Users className="w-5 h-5 text-blue-600 print:w-4 print:h-4" />
              <p className="text-sm text-gray-600">Total Students</p>
            </div>
            <p className="text-3xl font-bold text-gray-900 print:text-2xl">{report.statistics.total_students}</p>
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200 print:rounded-none print:p-3">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="w-5 h-5 text-green-600 print:w-4 print:h-4" />
              <p className="text-sm text-gray-600">Class Average</p>
            </div>
            <p className="text-3xl font-bold text-green-600 print:text-2xl">{report.statistics.average_percentage.toFixed(1)}%</p>
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200 print:rounded-none print:p-3">
            <div className="flex items-center gap-3 mb-2">
              <Award className="w-5 h-5 text-yellow-600 print:w-4 print:h-4" />
              <p className="text-sm text-gray-600">Highest Score</p>
            </div>
            <p className="text-3xl font-bold text-gray-900 print:text-2xl">{report.statistics.highest_percentage.toFixed(1)}%</p>
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200 print:rounded-none print:p-3">
            <div className="flex items-center gap-3 mb-2">
              <TrendingUp className="w-5 h-5 text-red-600 print:w-4 print:h-4" />
              <p className="text-sm text-gray-600">Lowest Score</p>
            </div>
            <p className="text-3xl font-bold text-gray-900 print:text-2xl">{report.statistics.lowest_percentage.toFixed(1)}%</p>
          </div>
        </div>

        {/* Class Report Table */}
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden print:rounded-none">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700 print:px-2 print:py-2 print:text-xs">Rank</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700 print:px-2 print:py-2 print:text-xs">Adm No.</th>
                  <th className="px-4 py-3 text-left font-semibold text-gray-700 print:px-2 print:py-2 print:text-xs">Student Name</th>
                  {report.subjects.map((subject) => (
                    <th key={subject.id} className="px-4 py-3 text-center font-semibold text-gray-700 print:px-2 print:py-2 print:text-xs">
                      <div>{subject.code}</div>
                      <div className="text-xs text-gray-500 font-normal">/{subject.max_marks}</div>
                    </th>
                  ))}
                  <th className="px-4 py-3 text-center font-semibold text-gray-700 print:px-2 print:py-2 print:text-xs">Total</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700 print:px-2 print:py-2 print:text-xs">Avg %</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700 print:px-2 print:py-2 print:text-xs">Grade</th>
                  <th className="px-4 py-3 text-center font-semibold text-gray-700 print:px-2 print:py-2 print:text-xs">Points</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {report.students.map((student) => (
                  <tr key={student.student_id} className="hover:bg-gray-50 print:hover:bg-white">
                    <td className="px-4 py-3 font-semibold text-gray-900 print:px-2 print:py-2 print:text-xs">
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
                        <td key={subject.id} className="px-4 py-3 text-center print:px-2 print:py-2 print:text-xs">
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
                    <td className="px-4 py-3 text-center font-semibold text-gray-900 print:px-2 print:py-2 print:text-xs">
                      {student.total_marks.toFixed(0)}/{student.max_marks}
                    </td>
                    <td className="px-4 py-3 text-center font-semibold text-blue-600 print:px-2 print:py-2 print:text-xs">
                      {student.average_percentage.toFixed(1)}%
                    </td>
                    <td className={`px-4 py-3 text-center font-bold print:px-2 print:py-2 print:text-xs ${getGradeColor(student.average_grade)}`}>
                      {student.average_grade}
                    </td>
                    <td className="px-4 py-3 text-center text-gray-900 print:px-2 print:py-2 print:text-xs">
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
          <div className="flex justify-between text-xs text-gray-600">
            <div>
              <p className="font-semibold mb-2">Signature:</p>
              <p className="mt-8 border-t border-gray-400 pt-1">Class Teacher</p>
            </div>
            <div className="text-center">
              <p>Generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}</p>
            </div>
            <div>
              <p className="font-semibold mb-2">Signature:</p>
              <p className="mt-8 border-t border-gray-400 pt-1">Principal</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}