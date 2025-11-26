'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ChartNoAxesColumn,
  ChevronDown,
  Printer,
  Download,
  Menu,
  School,
  X,
  Funnel,
  AlertTriangle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Assessment {
  id: number;
  academic_year_name: string;
  term_name: string;
  level_name: string;
  assessment_type_name: string;
  is_combined: boolean;
}

interface Classroom {
  id: number;
  name: string;
  full_name: string;
}

interface Subject {
  id: number;
  code: string;
  name: string;
  abbreviation: string;
}

interface StudentInfo {
  admission_number: string;
  name: string;
}

interface GradeDistributionItem {
  grade: string;
  count: number;
  percentage: number;
  students: StudentInfo[];
}

interface GradeDistributionData {
  assessment: Assessment;
  classroom: Classroom | null;
  subject: Subject | null;
  distribution: GradeDistributionItem[];
  total_students: number;
  mean_score: number;
  mean_grade: string;
}

export default function GradeDistributionPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;

  const [data, setData] = useState<GradeDistributionData | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(false);

  // Filter state
  const [selectedClassroom, setSelectedClassroom] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');

  useEffect(() => {
    fetchClassrooms();
    fetchSubjects();
  }, [assessmentId]);

  useEffect(() => {
    // Fetch grade distribution when classrooms are loaded
    if (classrooms.length >= 0) {
      fetchGradeDistribution();
    }
  }, [classrooms]);

  const fetchClassrooms = async () => {
    try {
      const response = await api.get<{ classrooms: Classroom[] }>(
        `/api/school/academics/assessments/${assessmentId}/classrooms/`
      );
      setClassrooms(response.classrooms || []);
    } catch (error: any) {
      console.error('Error fetching classrooms:', error);
    }
  };

  const fetchSubjects = async () => {
    try {
      const response = await api.get<{ papers: any[] }>(
        `/api/school/academics/assessments/${assessmentId}/papers/`
      );
      // Extract unique subjects from papers, sorted by code
      const uniqueSubjects = new Map<number, Subject>();
      response.papers?.forEach((paper: any) => {
        if (!uniqueSubjects.has(paper.subject)) {
          uniqueSubjects.set(paper.subject, {
            id: paper.subject,
            code: paper.subject_code || '',
            name: paper.subject_name,
            abbreviation: paper.subject_abbreviation,
          });
        }
      });
      // Sort by code
      const sortedSubjects = Array.from(uniqueSubjects.values()).sort((a, b) =>
        (a.code || '').localeCompare(b.code || '')
      );
      setSubjects(sortedSubjects);
    } catch (error: any) {
      console.error('Error fetching subjects:', error);
    }
  };

  const fetchGradeDistribution = async (classroomId?: string, subjectId?: string) => {
    try {
      setLoading(true);
      let url = `/api/school/academics/assessments/${assessmentId}/grade-distribution/`;
      const params = new URLSearchParams();

      const classId = classroomId !== undefined ? classroomId : selectedClassroom;
      const subjId = subjectId !== undefined ? subjectId : selectedSubject;

      if (classId && classId !== 'all') {
        params.append('classroom_id', classId);
      }
      if (subjId && subjId !== 'all') {
        params.append('subject_id', subjId);
      }

      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const response = await api.get<GradeDistributionData>(url);
      setData(response);
    } catch (error: any) {
      console.error('Error fetching grade distribution:', error);
      toast.error(error.message || 'Failed to fetch grade distribution');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = () => {
    fetchGradeDistribution(selectedClassroom, selectedSubject);
    setShowFilterModal(false);
  };

  const handleClearFilter = () => {
    setSelectedClassroom('all');
    setSelectedSubject('all');
    fetchGradeDistribution('all', 'all');
    setShowFilterModal(false);
  };

  const handlePrint = () => {
    window.print();
    toast.success('Opening print dialog...');
  };

  const handleDownload = () => {
    toast.info('Download feature coming soon!');
    setShowActionsMenu(false);
  };

  const handleBackToReports = () => {
    router.push(`/school/academics/assessments/${assessmentId}/reports`);
    setShowActionsMenu(false);
  };

  // Get color for grade bar
  const getGradeColor = (grade: string) => {
    const gradeUpper = grade.toUpperCase();
    if (gradeUpper === 'A' || gradeUpper === 'A+' || gradeUpper === 'A-') return 'bg-green-500';
    if (gradeUpper === 'B' || gradeUpper === 'B+' || gradeUpper === 'B-') return 'bg-blue-500';
    if (gradeUpper === 'C' || gradeUpper === 'C+' || gradeUpper === 'C-') return 'bg-yellow-500';
    if (gradeUpper === 'D' || gradeUpper === 'D+' || gradeUpper === 'D-') return 'bg-orange-500';
    if (gradeUpper === 'E' || gradeUpper === 'F') return 'bg-red-500';
    return 'bg-gray-500';
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-navy"></div>
        </div>
      </A4Container>
    );
  }

  if (!data) {
    return (
      <A4Container>
        <div className="text-center py-12 text-gray-500">
          <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-red-500" />
          <p>Failed to load grade distribution</p>
        </div>
      </A4Container>
    );
  }

  return (
    <>
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          nav,
          aside,
          header:not(.print-header),
          footer,
          .sidebar,
          .menu,
          .navigation,
          .no-print {
            display: none !important;
          }
          #print-container,
          #print-container * {
            visibility: visible;
          }
          #print-container {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 20px;
          }
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
            background: white;
          }
        }
      `}</style>

      <div id="print-container">
        <A4Container>
          {/* Header */}
          <div className="flex items-center justify-between mb-4 no-print">
            <div className="flex items-center gap-2">
              <ChartNoAxesColumn className="w-5 h-5 text-school-primary-navy" />
              <h1 className="text-xl font-semibold text-school-primary-navy">Grade Distribution</h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowFilterModal(true)}
                className="flex items-center gap-2 px-3 py-1.5 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50"
              >
                <Funnel className="w-4 h-4" />
                Filter
              </button>
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-3 py-1.5 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50"
              >
                <Printer className="w-4 h-4" />
                Print
              </button>
              <div className="relative">
                <button
                  onClick={() => setShowActionsMenu(!showActionsMenu)}
                  className="flex items-center gap-2 px-3 py-1.5 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50"
                >
                  Actions
                  <ChevronDown className="w-4 h-4" />
                </button>

                {showActionsMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-10">
                    <div className="p-1">
                      <button
                        onClick={handleDownload}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download</span>
                      </button>
                      <button
                        onClick={handleBackToReports}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                      >
                        <Menu className="w-4 h-4" />
                        <span>Reports & Analysis</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Print Header - only visible when printing */}
          <div className="print-header hidden print:block mb-4">
            <div className="flex items-center gap-2 mb-3">
              <ChartNoAxesColumn className="w-6 h-6 text-school-primary-navy" />
              <h1 className="text-2xl font-bold text-school-primary-navy">Grade Distribution</h1>
            </div>
          </div>

          {/* Assessment Info - Same style as classroom results */}
          <div className="mb-3">
            <h2 className="text-base font-medium text-gray-900 mb-1">
              {data.assessment.academic_year_name} {data.assessment.level_name} {data.assessment.term_name}{' '}
              {data.assessment.is_combined ? 'Combined' : data.assessment.assessment_type_name}
            </h2>
            <p className="text-sm text-gray-700 mb-1">
              <span className="font-medium">
                {data.classroom ? data.classroom.full_name : 'All Classrooms'}
                {data.subject && ` - ${data.subject.name}`}
              </span>
              {' '}({data.total_students} students)
            </p>
            <p className="text-sm text-gray-700">
              <span className="font-medium">Mean:</span> {data.mean_score?.toFixed(2) || '0.00'}{' '}
              <span className="ml-3 font-medium">Mean Grade:</span> {data.mean_grade || '-'}
            </p>
          </div>

          {/* Grade Distribution Chart */}
          <div className="bg-white border border-gray-200 rounded overflow-hidden mb-4">
            <div className="p-4">
              <h3 className="text-sm font-medium text-gray-700 mb-4">Distribution Chart</h3>
              {data.distribution.length === 0 ? (
                <div className="text-center py-8 text-gray-500 text-sm">
                  No grade distribution data available
                </div>
              ) : (
                <div className="space-y-2">
                  {data.distribution.map((item) => (
                    <div key={item.grade} className="flex items-center gap-3">
                      <div className="w-12 text-sm font-bold text-gray-900">{item.grade}</div>
                      <div className="flex-1 h-6 bg-gray-100 rounded overflow-hidden">
                        <div
                          className={`h-full ${getGradeColor(item.grade)} transition-all`}
                          style={{ width: `${item.percentage || 0}%` }}
                        />
                      </div>
                      <div className="w-16 text-sm text-gray-600 text-right">
                        {item.count} ({item.percentage?.toFixed(1) || 0}%)
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Grade Distribution Table */}
          <div className="bg-white border border-gray-200 rounded overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left py-2 px-3 text-xs font-medium text-gray-700">Grade</th>
                    <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Count</th>
                    <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">%</th>
                    <th className="text-left py-2 px-3 text-xs font-medium text-gray-700">Students</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {data.distribution.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8 text-gray-500 text-xs">
                        No grade distribution data available
                      </td>
                    </tr>
                  ) : (
                    data.distribution.map((item) => (
                      <tr key={item.grade} className="hover:bg-gray-50">
                        <td className="py-2 px-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-bold text-white ${getGradeColor(item.grade)}`}>
                            {item.grade}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-xs text-center font-semibold text-gray-900">
                          {item.count}
                        </td>
                        <td className="py-2 px-3 text-xs text-center text-gray-600">
                          {item.percentage?.toFixed(1) || 0}%
                        </td>
                        <td className="py-2 px-3">
                          <div className="text-xs text-gray-700 max-w-md">
                            {item.students.slice(0, 10).map((student, idx) => (
                              <span key={idx}>
                                {student.admission_number} {student.name}
                                {idx < Math.min(item.students.length - 1, 9) && ', '}
                              </span>
                            ))}
                            {item.students.length > 10 && (
                              <span className="text-gray-500"> ... and {item.students.length - 10} more</span>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot className="bg-school-primary-navy/5 border-t-2 border-school-primary-navy">
                  <tr>
                    <td className="py-2 px-3 text-xs font-bold text-school-primary-navy">Total</td>
                    <td className="py-2 px-3 text-xs font-bold text-center text-school-primary-navy">
                      {data.total_students}
                    </td>
                    <td className="py-2 px-3 text-xs font-bold text-center text-school-primary-navy">
                      100%
                    </td>
                    <td className="py-2 px-3"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </A4Container>
      </div>

      {/* Filter Modal */}
      {showFilterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowFilterModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-6 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">
                Filter Grade Distribution
              </h2>
              <button
                type="button"
                onClick={() => setShowFilterModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Classroom Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Classroom
                </label>
                <Select value={selectedClassroom} onValueChange={setSelectedClassroom}>
                  <SelectTrigger className="w-full h-11">
                    <SelectValue placeholder="All classrooms" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All classrooms</SelectItem>
                    {classrooms.map((classroom) => (
                      <SelectItem key={classroom.id} value={classroom.id.toString()}>
                        {classroom.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Subject Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Subject
                </label>
                <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                  <SelectTrigger className="w-full h-11">
                    <SelectValue placeholder="All subjects (Overall Grade)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All subjects (Overall Grade)</SelectItem>
                    {subjects.map((subject) => (
                      <SelectItem key={subject.id} value={subject.id.toString()}>
                        {subject.code} {subject.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-gray-200 px-6 py-3 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={handleClearFilter}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Clear
              </button>
              <button
                onClick={handleApplyFilter}
                className="px-4 py-2 text-sm font-medium text-white bg-school-primary-navy rounded-lg hover:opacity-90"
              >
                Apply Filter
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
