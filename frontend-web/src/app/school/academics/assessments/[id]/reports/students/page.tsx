'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  School,
  Printer,
  ChevronDown,
  Download,
  Menu,
  FileText,
  AlertTriangle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';

interface Assessment {
  id: number;
  academic_year_name: string;
  term_name: string;
  level_name: string;
  assessment_type_name: string;
  is_combined: boolean;
  show_ranking: boolean;
}

interface Subject {
  id: number;
  code: string;
  name: string;
  abbreviation: string;
}

interface StudentResult {
  enrollment_id: number;
  student_id: number;
  student_name: string;
  admission_number: string;
  classroom_name: string;
  position: number | null;
  subjects: {
    [subjectId: number]: {
      score: number | null;
      grade: string;
      is_assigned: boolean;
    };
  };
  total: number;
  mean: number;
  grade: string;
}

interface SubjectAverage {
  subject_id: number;
  average_score: number;
  average_grade: string;
}

interface OverallResultsData {
  assessment: Assessment;
  subjects: Subject[];
  students: StudentResult[];
  subject_averages: SubjectAverage[];
  total_average: number;
  mean_average: number;
  grade_average: string;
  total_students: number;
  overall_mean_score: number;
  overall_mean_grade: string;
}

export default function OverallStudentResultsPage() {
  const router = useRouter();
  const params = useParams();

  const assessmentId = params.id as string;

  const [data, setData] = useState<OverallResultsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showActionsMenu, setShowActionsMenu] = useState(false);

  useEffect(() => {
    fetchOverallResults();
  }, [assessmentId]);

  const fetchOverallResults = async () => {
    try {
      setLoading(true);
      const response = await api.get<OverallResultsData>(
        `/api/school/academics/assessments/${assessmentId}/overall-results/`
      );
      setData(response);
    } catch (error: any) {
      console.error('Error fetching overall results:', error);
      toast.error(error.message || 'Failed to fetch overall results');
    } finally {
      setLoading(false);
    }
  };

  const handlePrint = () => {
    window.print();
    toast.success('Opening print dialog...');
  };

  const handleDownload = () => {
    toast.info('Download feature coming soon!');
    setShowActionsMenu(false);
  };

  const handlePrintAllReports = () => {
    toast.info('Print all reports feature coming soon!');
    setShowActionsMenu(false);
  };

  const handleReportsAnalysis = () => {
    router.push(`/school/academics/assessments/${assessmentId}/reports`);
    setShowActionsMenu(false);
  };

  const handleViewStudentReport = (studentId: number) => {
    router.push(`/school/academics/assessments/${assessmentId}/students/${studentId}`);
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
          <p>Failed to load overall results</p>
        </div>
      </A4Container>
    );
  }

  return (
    <>
      <style jsx global>{`
        @media print {
          /* Hide all page elements except the report */
          body * {
            visibility: hidden;
          }

          /* Hide navigation, sidebars, and UI elements */
          nav,
          aside,
          header:not(.print-header),
          footer,
          .sidebar,
          .menu,
          .navigation,
          .no-print,
          [role="navigation"],
          [role="banner"],
          [role="complementary"] {
            display: none !important;
          }

          /* Show only the report container and its contents */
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

          /* Ensure colors print correctly */
          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
            background: white;
          }

          /* Remove page breaks inside table rows */
          tr {
            page-break-inside: avoid;
          }

          /* Ensure table fits on page */
          table {
            width: 100%;
            font-size: 10pt;
          }

          /* Hide scroll bars */
          * {
            overflow: visible !important;
          }

          /* Show print header */
          .print-header {
            display: block !important;
          }

          /* Ensure proper spacing for print */
          h1, h2, h3 {
            page-break-after: avoid;
          }
        }
      `}</style>

      <div id="print-container">
        <A4Container>
          {/* Header */}
          <div className="flex items-center justify-between mb-4 no-print">
            <div className="flex items-center gap-2">
              <School className="w-5 h-5 text-school-primary-navy" />
              <h1 className="text-xl font-semibold text-school-primary-navy">Overall Results</h1>
            </div>
            <div className="flex items-center gap-2">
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
                        onClick={handlePrintAllReports}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                      >
                        <Printer className="w-4 h-4" />
                        <span>Print All Reports</span>
                      </button>
                      <button
                        onClick={handleReportsAnalysis}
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
              <School className="w-6 h-6 text-school-primary-navy" />
              <h1 className="text-2xl font-bold text-school-primary-navy">Overall Results</h1>
            </div>
          </div>

          {/* Assessment Info */}
          <div className="mb-3">
            <h2 className="text-base font-medium text-gray-900 mb-1">
              {data.assessment.academic_year_name} {data.assessment.level_name} {data.assessment.term_name}{' '}
              {data.assessment.is_combined ? 'Combined' : data.assessment.assessment_type_name}
            </h2>
            <p className="text-sm text-gray-700 mb-1">
              <span className="font-medium">All Students:</span> {data.total_students} enrolled
            </p>
            <p className="text-sm text-gray-700">
              <span className="font-medium">Mean:</span> {data.overall_mean_score?.toFixed(2) || data.mean_average?.toFixed(2) || '0.00'}{' '}
              <span className="ml-3 font-medium">Mean Grade:</span> {data.overall_mean_grade || data.grade_average || '-'}
            </p>
          </div>

          {/* Results Table */}
          <div className="bg-white border border-gray-200 rounded overflow-hidden">
            {data.students.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No students found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left py-2 px-2 text-xs font-medium text-gray-700 sticky left-0 bg-gray-50 z-10">
                        Name
                      </th>
                      <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">ADM.NO.</th>
                      {data.subjects.map((subject) => (
                        <th key={subject.id} className="text-center py-2 px-2 text-xs font-medium text-gray-700">
                          {subject.abbreviation}
                        </th>
                      ))}
                      <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">TOTAL</th>
                      <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Mean</th>
                      <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Grade</th>
                      <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data.students.map((student) => (
                      <tr key={student.enrollment_id} className="hover:bg-gray-50">
                        <td className="py-1.5 px-2 text-xs sticky left-0 bg-white z-10">
                          <span className="font-medium text-gray-900">
                            {data.assessment.show_ranking && student.position && (
                              <span className="text-school-primary-navy mr-1">{student.position}</span>
                            )}
                            {student.student_name}
                          </span>
                        </td>
                        <td className="py-1.5 px-2 text-xs text-center text-gray-600">
                          {student.admission_number}
                        </td>
                        {data.subjects.map((subject) => {
                          const subjectResult = student.subjects[subject.id];
                          return (
                            <td key={subject.id} className="py-1.5 px-2 text-xs text-center">
                              {subjectResult && subjectResult.is_assigned ? (
                                <span className="font-medium text-gray-900">
                                  {subjectResult.score !== null ? subjectResult.score : '-'}
                                </span>
                              ) : (
                                <span className="text-gray-400">-</span>
                              )}
                            </td>
                          );
                        })}
                        <td className="py-1.5 px-2 text-xs text-center font-semibold text-gray-900">
                          {student.total}
                        </td>
                        <td className="py-1.5 px-2 text-xs text-center font-semibold text-gray-900">
                          {student.mean}
                        </td>
                        <td className="py-1.5 px-2 text-xs text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded font-medium ${
                            ['X', 'Y', 'XY'].includes(student.grade)
                              ? 'bg-gray-100 text-gray-500 border border-gray-300'
                              : 'bg-green-100 text-green-700 border border-green-200'
                          }`}>
                            {student.grade}
                          </span>
                        </td>
                        <td className="py-1.5 px-2 text-xs text-center">
                          <button
                            onClick={() => handleViewStudentReport(student.student_id)}
                            className="inline-flex items-center gap-1 px-2 py-1 text-xs text-school-primary-navy hover:bg-school-primary-navy/10 rounded"
                          >
                            <FileText className="w-3 h-3" />
                            Report
                          </button>
                        </td>
                      </tr>
                    ))}

                    {/* Average Row */}
                    <tr className="bg-school-primary-navy/5 font-semibold border-t-2 border-school-primary-navy">
                      <td className="py-1.5 px-2 text-xs sticky left-0 bg-school-primary-navy/5 z-10">
                        <span className="font-bold text-school-primary-navy">Average</span>
                      </td>
                      <td className="py-1.5 px-2 text-xs text-center text-gray-600">-</td>
                      {data.subjects.map((subject) => {
                        const subjectAvg = data.subject_averages.find((avg) => avg.subject_id === subject.id);
                        return (
                          <td key={subject.id} className="py-1.5 px-2 text-xs text-center">
                            {subjectAvg && subjectAvg.average_score > 0 ? (
                              <span className="font-semibold text-school-primary-navy">
                                {subjectAvg.average_score.toFixed(2)}
                              </span>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                          </td>
                        );
                      })}
                      <td className="py-1.5 px-2 text-xs text-center font-bold text-school-primary-navy">
                        {data.total_average}
                      </td>
                      <td className="py-1.5 px-2 text-xs text-center font-bold text-school-primary-navy">
                        {data.mean_average}
                      </td>
                      <td className="py-1.5 px-2 text-xs text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-school-primary-navy text-white font-bold">
                          {data.grade_average}
                        </span>
                      </td>
                      <td className="py-1.5 px-2 text-xs text-center">-</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </A4Container>
      </div>
    </>
  );
}
