'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  School,
  Printer,
  ChevronDown,
  Download,
  AlertTriangle,
  FileText,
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
                  <div className="absolute right-0 top-full mt-1 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
                    <button
                      onClick={handleDownload}
                      className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <Download className="w-4 h-4" />
                      Download Report
                    </button>
                    <button
                      onClick={handlePrintAllReports}
                      className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <FileText className="w-4 h-4" />
                      Print All Student Reports
                    </button>
                    <button
                      onClick={handleReportsAnalysis}
                      className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                    >
                      <School className="w-4 h-4" />
                      Back to Reports
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Assessment Info */}
          <div className="bg-school-primary-navy text-white p-4 rounded-lg mb-4">
            <h2 className="text-lg font-semibold">
              {data.assessment.academic_year_name} - {data.assessment.term_name} {data.assessment.assessment_type_name}
            </h2>
            <p className="text-sm text-white/80">{data.assessment.level_name} - All Students ({data.total_students} enrolled)</p>
          </div>

          {/* Results Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="bg-gray-100 border-b-2 border-gray-300">
                  <th className="border border-gray-300 p-1.5 text-left font-semibold" rowSpan={2}>
                    #
                  </th>
                  <th className="border border-gray-300 p-1.5 text-left font-semibold" rowSpan={2}>
                    Adm No
                  </th>
                  <th className="border border-gray-300 p-1.5 text-left font-semibold" rowSpan={2}>
                    Student Name
                  </th>
                  <th className="border border-gray-300 p-1.5 text-left font-semibold" rowSpan={2}>
                    Class
                  </th>
                  {data.subjects.map((subject) => (
                    <th
                      key={subject.id}
                      className="border border-gray-300 p-1.5 text-center font-semibold"
                      colSpan={2}
                    >
                      {subject.abbreviation}
                    </th>
                  ))}
                  <th className="border border-gray-300 p-1.5 text-center font-semibold bg-blue-50" rowSpan={2}>
                    Total
                  </th>
                  <th className="border border-gray-300 p-1.5 text-center font-semibold bg-blue-50" rowSpan={2}>
                    Mean
                  </th>
                  <th className="border border-gray-300 p-1.5 text-center font-semibold bg-blue-50" rowSpan={2}>
                    Grade
                  </th>
                  {data.assessment.show_ranking && (
                    <th className="border border-gray-300 p-1.5 text-center font-semibold bg-blue-50" rowSpan={2}>
                      Position
                    </th>
                  )}
                  <th className="border border-gray-300 p-1.5 text-center font-semibold no-print" rowSpan={2}>
                    Actions
                  </th>
                </tr>
                <tr className="bg-gray-100 border-b-2 border-gray-300">
                  {data.subjects.map((subject) => (
                    <React.Fragment key={`header-${subject.id}`}>
                      <th className="border border-gray-300 p-1 text-center text-[10px] font-medium">
                        Score
                      </th>
                      <th className="border border-gray-300 p-1 text-center text-[10px] font-medium">
                        Grade
                      </th>
                    </React.Fragment>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.students.map((student, index) => (
                  <tr key={student.enrollment_id} className="hover:bg-gray-50">
                    <td className="border border-gray-300 p-1.5 text-center">{index + 1}</td>
                    <td className="border border-gray-300 p-1.5">{student.admission_number}</td>
                    <td className="border border-gray-300 p-1.5 font-medium">{student.student_name}</td>
                    <td className="border border-gray-300 p-1.5 text-xs text-gray-600">{student.classroom_name}</td>
                    {data.subjects.map((subject) => {
                      const subjectResult = student.subjects[subject.id];
                      return (
                        <React.Fragment key={`${student.enrollment_id}-${subject.id}`}>
                          <td className="border border-gray-300 p-1.5 text-center">
                            {subjectResult?.is_assigned
                              ? subjectResult.score !== null
                                ? subjectResult.score.toFixed(0)
                                : '-'
                              : ''}
                          </td>
                          <td className="border border-gray-300 p-1.5 text-center font-medium">
                            {subjectResult?.is_assigned ? subjectResult.grade || '-' : ''}
                          </td>
                        </React.Fragment>
                      );
                    })}
                    <td className="border border-gray-300 p-1.5 text-center font-semibold bg-blue-50">
                      {student.total.toFixed(0)}
                    </td>
                    <td className="border border-gray-300 p-1.5 text-center font-semibold bg-blue-50">
                      {student.mean.toFixed(2)}
                    </td>
                    <td className="border border-gray-300 p-1.5 text-center font-bold bg-blue-50">
                      {student.grade}
                    </td>
                    {data.assessment.show_ranking && (
                      <td className="border border-gray-300 p-1.5 text-center font-semibold bg-blue-50">
                        {student.position || '-'}
                      </td>
                    )}
                    <td className="border border-gray-300 p-1.5 text-center no-print">
                      <button
                        onClick={() => handleViewStudentReport(student.student_id)}
                        className="text-school-primary-navy hover:underline text-xs"
                      >
                        View Report
                      </button>
                    </td>
                  </tr>
                ))}
                {/* Average Row */}
                <tr className="bg-yellow-50 font-semibold border-t-2 border-gray-400">
                  <td colSpan={4} className="border border-gray-300 p-1.5 text-right">
                    Class Average:
                  </td>
                  {data.subjects.map((subject) => {
                    const avg = data.subject_averages.find((a) => a.subject_id === subject.id);
                    return (
                      <React.Fragment key={`avg-${subject.id}`}>
                        <td className="border border-gray-300 p-1.5 text-center">
                          {avg ? avg.average_score.toFixed(0) : '-'}
                        </td>
                        <td className="border border-gray-300 p-1.5 text-center font-bold">
                          {avg ? avg.average_grade : '-'}
                        </td>
                      </React.Fragment>
                    );
                  })}
                  <td className="border border-gray-300 p-1.5 text-center bg-yellow-100">
                    {data.total_average.toFixed(0)}
                  </td>
                  <td className="border border-gray-300 p-1.5 text-center bg-yellow-100">
                    {data.mean_average.toFixed(2)}
                  </td>
                  <td className="border border-gray-300 p-1.5 text-center font-bold bg-yellow-100">
                    {data.grade_average}
                  </td>
                  {data.assessment.show_ranking && (
                    <td className="border border-gray-300 p-1.5 bg-yellow-100"></td>
                  )}
                  <td className="border border-gray-300 p-1.5 no-print"></td>
                </tr>
              </tbody>
            </table>
          </div>
        </A4Container>
      </div>
    </>
  );
}
