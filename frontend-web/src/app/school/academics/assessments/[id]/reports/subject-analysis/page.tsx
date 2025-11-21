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
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <TrendingUpDown className="w-6 h-6 text-gray-700" />
                <h1 className="text-2xl font-bold text-gray-900">Subject Analysis</h1>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  onClick={() => setShowFilterModal(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
                >
                  <Funnel className="w-4 h-4" />
                  Filter
                </button>
                <div className="relative">
                  <button
                    onClick={() => setShowActionsMenu(!showActionsMenu)}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 text-sm"
                  >
                    Actions
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  {showActionsMenu && (
                    <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
                      <button
                        onClick={handlePrint}
                        className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <Printer className="w-4 h-4" />
                        Print
                      </button>
                      <button
                        onClick={handleDownloadPDF}
                        className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <Download className="w-4 h-4" />
                        Download PDF
                      </button>
                      <button
                        onClick={handleDownloadExcel}
                        className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <FileSpreadsheet className="w-4 h-4" />
                        Download Excel
                      </button>
                      <button
                        onClick={handlePrintAllReports}
                        className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <FileText className="w-4 h-4" />
                        All Reports
                      </button>
                      <button
                        onClick={handleBackToReports}
                        className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <School className="w-4 h-4" />
                        Reports and Analysis
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Assessment Info */}
            <div className="bg-school-primary-navy text-white p-4 rounded-lg">
              <h2 className="text-lg font-semibold">
                {data.assessment.academic_year_name} - {data.assessment.term_name}{' '}
                {data.assessment.assessment_type_name}
              </h2>
              <p className="text-sm text-white/80">{data.assessment.level_name}</p>
            </div>

            {/* Classroom Info */}
            {data.classroom && (
              <div className="text-sm text-gray-700">
                <span className="font-medium">Classroom:</span>{' '}
                <span className="text-gray-900">{data.classroom.full_name}</span>
              </div>
            )}

            {/* Subject Analysis Table */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b border-gray-200 bg-gray-50">
                    <tr>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Subject</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Enrolled</th>
                      {data.grades.map((grade) => (
                        <th key={grade.abbreviation} className="text-center py-2 px-2 text-xs font-bold text-gray-700">
                          {grade.abbreviation}
                        </th>
                      ))}
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Mean</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">M.Grade</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Compare</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Deviation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data.subjects.length === 0 ? (
                      <tr>
                        <td colSpan={data.grades.length + 6} className="text-center py-8 text-gray-500 text-xs">
                          No subject analysis data available
                        </td>
                      </tr>
                    ) : (
                      data.subjects.map((subject) => (
                        <tr key={subject.subject_id} className="hover:bg-gray-50">
                          <td className="py-2 px-3 text-xs text-gray-900">{subject.subject_abbreviation}</td>
                          <td className="py-2 px-3 text-xs text-gray-700">{subject.enrolled}</td>
                          {data.grades.map((grade) => (
                            <td key={grade.abbreviation} className="py-2 px-2 text-xs text-center text-gray-700">
                              {subject.grade_counts[grade.abbreviation] || 0}
                            </td>
                          ))}
                          <td className="py-2 px-3 text-xs text-gray-900">{subject.mean_score.toFixed(0)}</td>
                          <td className="py-2 px-3 text-xs font-bold text-school-primary-navy">{subject.mean_grade}</td>
                          <td className="py-2 px-3 text-xs text-gray-700">-</td>
                          <td className="py-2 px-3 text-xs text-gray-700">-</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                  <tfoot className="border-t-2 border-gray-300 bg-gray-50">
                    <tr>
                      <td className="py-2 px-3 text-xs font-bold text-gray-900">Overall</td>
                      <td className="py-2 px-3 text-xs font-bold text-gray-900">{data.overall.total_enrolled}</td>
                      {data.grades.map((grade) => (
                        <td key={grade.abbreviation} className="py-2 px-2 text-xs text-center font-bold text-gray-900">
                          {data.overall.grade_counts[grade.abbreviation] || 0}
                        </td>
                      ))}
                      <td className="py-2 px-3 text-xs font-bold text-gray-900">{data.overall.mean_score.toFixed(0)}</td>
                      <td className="py-2 px-3 text-xs font-bold text-school-primary-navy">{data.overall.mean_grade}</td>
                      <td className="py-2 px-3 text-xs text-gray-700">-</td>
                      <td className="py-2 px-3 text-xs text-gray-700">-</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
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
