'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  TrendingUpDown,
  Funnel,
  ChevronDown,
  Printer,
  Download,
  FileText,
  School,
  X,
  FileSpreadsheet,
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

interface Grade {
  abbreviation: string;
  name: string;
  points: number;
}

interface SubjectStats {
  subject_id: number;
  subject_name: string;
  subject_abbreviation: string;
  enrolled: number;
  grade_counts: { [key: string]: number };
  mean_score: number;
  mean_grade: string;
}

interface OverallStats {
  total_enrolled: number;
  grade_counts: { [key: string]: number };
  mean_score: number;
  mean_grade: string;
}

interface SubjectAnalysisData {
  assessment: Assessment;
  classroom: Classroom | null;
  grades: Grade[];
  subjects: SubjectStats[];
  overall: OverallStats;
}

export default function SubjectAnalysisPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;

  const [data, setData] = useState<SubjectAnalysisData | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(false);

  // Filter state
  const [selectedClassroom, setSelectedClassroom] = useState<string>('');

  useEffect(() => {
    fetchClassrooms();
    fetchSubjectAnalysis();
  }, [assessmentId]);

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

  const fetchSubjectAnalysis = async (classroomId?: string) => {
    try {
      setLoading(true);
      let url = `/api/school/academics/assessments/${assessmentId}/subject-analysis/`;

      if (classroomId) {
        url += `?classroom_id=${classroomId}`;
      }

      const response = await api.get<SubjectAnalysisData>(url);
      setData(response);
    } catch (error: any) {
      console.error('Error fetching subject analysis:', error);
      toast.error(error.message || 'Failed to fetch subject analysis');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = () => {
    fetchSubjectAnalysis(selectedClassroom);
    setShowFilterModal(false);
  };

  const handleClearFilter = () => {
    setSelectedClassroom('');
    fetchSubjectAnalysis('');
    setShowFilterModal(false);
  };

  const handlePrint = () => {
    window.print();
    toast.success('Opening print dialog...');
  };

  const handleDownloadPDF = () => {
    toast.info('Download PDF feature coming soon!');
    setShowActionsMenu(false);
  };

  const handleDownloadExcel = () => {
    toast.info('Download Excel feature coming soon!');
    setShowActionsMenu(false);
  };

  const handlePrintAllReports = () => {
    toast.info('Print all reports feature coming soon!');
    setShowActionsMenu(false);
  };

  const handleBackToReports = () => {
    router.push(`/school/academics/assessments/${assessmentId}/reports`);
    setShowActionsMenu(false);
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
          <p>Failed to load subject analysis</p>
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
              <TrendingUpDown className="w-5 h-5 text-school-primary-navy" />
              <h1 className="text-xl font-semibold text-school-primary-navy">Subject Analysis</h1>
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
                        onClick={handleDownloadPDF}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                      >
                        <Download className="w-4 h-4" />
                        <span>Download PDF</span>
                      </button>
                      <button
                        onClick={handleDownloadExcel}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        <span>Download Excel</span>
                      </button>
                      <button
                        onClick={handleBackToReports}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                      >
                        <School className="w-4 h-4" />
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
              <TrendingUpDown className="w-6 h-6 text-school-primary-navy" />
              <h1 className="text-2xl font-bold text-school-primary-navy">Subject Analysis</h1>
            </div>
          </div>

          {/* Assessment Info */}
          <div className="mb-3">
            <h2 className="text-base font-medium text-gray-900 mb-1">
              {data.assessment.academic_year_name} {data.assessment.level_name} {data.assessment.term_name}{' '}
              {data.assessment.is_combined ? 'Combined' : data.assessment.assessment_type_name}
            </h2>
            <p className="text-sm text-gray-700">
              {data.classroom ? data.classroom.full_name : 'All Classrooms'}
              {' '}({data.overall.total_enrolled} students)
            </p>
          </div>

          {/* Subject Analysis Table */}
          <div className="bg-white border border-gray-200 rounded overflow-hidden">
            {data.subjects.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <p>No subject analysis data available</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-2 px-2 text-xs font-medium text-gray-700 sticky left-0 bg-gray-50 z-10">Subject</th>
                      <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Entry</th>
                      {data.grades.map((grade) => (
                        <th key={grade.abbreviation} className="text-center py-2 px-2 text-xs font-medium text-gray-700">
                          {grade.abbreviation}
                        </th>
                      ))}
                      <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Mean</th>
                      <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data.subjects.map((subject) => (
                      <tr key={subject.subject_id} className="hover:bg-gray-50">
                        <td className="py-1.5 px-2 text-xs sticky left-0 bg-white z-10">
                          <span className="font-medium text-gray-900">{subject.subject_abbreviation}</span>
                        </td>
                        <td className="py-1.5 px-2 text-xs text-center text-gray-600">{subject.enrolled}</td>
                        {data.grades.map((grade) => (
                          <td key={grade.abbreviation} className="py-1.5 px-2 text-xs text-center text-gray-700">
                            {subject.grade_counts[grade.abbreviation] || 0}
                          </td>
                        ))}
                        <td className="py-1.5 px-2 text-xs text-center font-semibold text-gray-900">
                          {subject.mean_score.toFixed(2)}
                        </td>
                        <td className="py-1.5 px-2 text-xs text-center">
                          <span className="inline-flex items-center px-2 py-0.5 rounded bg-green-100 text-green-700 border border-green-200 font-medium">
                            {subject.mean_grade}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {/* Overall Row */}
                    <tr className="bg-school-primary-navy/5 font-semibold border-t-2 border-school-primary-navy">
                      <td className="py-1.5 px-2 text-xs sticky left-0 bg-school-primary-navy/5 z-10">
                        <span className="font-bold text-school-primary-navy">Overall</span>
                      </td>
                      <td className="py-1.5 px-2 text-xs text-center font-bold text-school-primary-navy">
                        {data.overall.total_enrolled}
                      </td>
                      {data.grades.map((grade) => (
                        <td key={grade.abbreviation} className="py-1.5 px-2 text-xs text-center font-bold text-school-primary-navy">
                          {data.overall.grade_counts[grade.abbreviation] || 0}
                        </td>
                      ))}
                      <td className="py-1.5 px-2 text-xs text-center font-bold text-school-primary-navy">
                        {data.overall.mean_score.toFixed(2)}
                      </td>
                      <td className="py-1.5 px-2 text-xs text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-school-primary-navy text-white font-bold">
                          {data.overall.mean_grade}
                        </span>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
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
                Filter Subject Analysis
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
                <Select
                  value={selectedClassroom || 'all'}
                  onValueChange={(value) => setSelectedClassroom(value === 'all' ? '' : value)}
                >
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
