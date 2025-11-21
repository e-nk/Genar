'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ClipboardList,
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

interface SubjectScore {
  subject_name: string;
  subject_abbreviation: string;
  score: number | string;
}

interface StudentMarkSheet {
  admission_number: string;
  student_name: string;
  gender: string;
  stream: string;
  subjects: SubjectScore[];
  total: number;
  position: number;
}

interface MarkSheetData {
  assessment: Assessment;
  classroom: Classroom;
  students: StudentMarkSheet[];
}

export default function MarkSheetsPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;

  const [data, setData] = useState<MarkSheetData | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(false);

  // Filter state
  const [selectedClassroom, setSelectedClassroom] = useState<string>('');

  useEffect(() => {
    fetchClassrooms();
  }, [assessmentId]);

  useEffect(() => {
    if (classrooms.length > 0 && !selectedClassroom) {
      // Auto-select first classroom
      setSelectedClassroom(classrooms[0].id.toString());
      fetchMarkSheets(classrooms[0].id.toString());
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

  const fetchMarkSheets = async (classroomId: string) => {
    if (!classroomId) return;

    try {
      setLoading(true);
      const url = `/api/school/academics/assessments/${assessmentId}/mark-sheets/?classroom_id=${classroomId}`;
      const response = await api.get<MarkSheetData>(url);
      setData(response);
    } catch (error: any) {
      console.error('Error fetching mark sheets:', error);
      toast.error(error.message || 'Failed to fetch mark sheets');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = () => {
    if (!selectedClassroom) {
      toast.error('Please select a classroom');
      return;
    }
    fetchMarkSheets(selectedClassroom);
    setShowFilterModal(false);
  };

  const handleClearFilter = () => {
    if (classrooms.length > 0) {
      setSelectedClassroom(classrooms[0].id.toString());
      fetchMarkSheets(classrooms[0].id.toString());
    }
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
          <p>Failed to load mark sheets</p>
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
                <ClipboardList className="w-6 h-6 text-gray-700" />
                <h1 className="text-2xl font-bold text-gray-900">Mark Sheets</h1>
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
            <div className="text-sm text-gray-700">
              <span className="font-medium">Classroom:</span>{' '}
              <span className="text-gray-900">{data.classroom.full_name}</span>
            </div>

            {/* Mark Sheets Table */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b border-gray-200 bg-gray-50">
                    <tr>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Adm No.</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Name</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Gender</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Stream</th>
                      {data.students.length > 0 &&
                        data.students[0].subjects.map((subject, idx) => (
                          <th key={idx} className="text-center py-2 px-2 text-xs font-bold text-gray-700">
                            {subject.subject_abbreviation}
                          </th>
                        ))}
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Total</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Pos.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data.students.length === 0 ? (
                      <tr>
                        <td
                          colSpan={7}
                          className="text-center py-8 text-gray-500 text-xs"
                        >
                          No mark sheet data available
                        </td>
                      </tr>
                    ) : (
                      data.students.map((student, idx) => (
                        <tr key={idx} className="hover:bg-gray-50">
                          <td className="py-2 px-3 text-xs text-gray-900">
                            {student.admission_number}
                          </td>
                          <td className="py-2 px-3 text-xs text-gray-700">
                            {student.student_name}
                          </td>
                          <td className="py-2 px-3 text-xs text-gray-700">
                            {student.gender}
                          </td>
                          <td className="py-2 px-3 text-xs text-gray-700">
                            {student.stream}
                          </td>
                          {student.subjects.map((subject, subIdx) => (
                            <td key={subIdx} className="py-2 px-2 text-xs text-center text-gray-700">
                              {subject.score}
                            </td>
                          ))}
                          <td className="py-2 px-3 text-xs font-semibold text-gray-900">
                            {student.total}
                          </td>
                          <td className="py-2 px-3 text-xs font-bold text-school-primary-navy">
                            {student.position}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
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
                Filter Mark Sheets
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
                  Classroom <span className="text-red-500">*</span>
                </label>
                <Select value={selectedClassroom} onValueChange={setSelectedClassroom}>
                  <SelectTrigger className="w-full h-11">
                    <SelectValue placeholder="Select classroom" />
                  </SelectTrigger>
                  <SelectContent>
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
