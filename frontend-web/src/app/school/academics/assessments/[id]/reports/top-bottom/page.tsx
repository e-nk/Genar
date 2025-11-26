'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ChevronsUpDown,
  Funnel,
  Menu,
  Printer,
  Download,
  FileText,
  School,
  X,
  Eye,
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
  show_ranking: boolean;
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

interface Performer {
  student_id: number;
  student_name: string;
  admission_number: string;
  classroom_name: string;
  position: number;
  subjects: {
    [subjectId: number]: {
      score: number | null;
      is_assigned: boolean;
    };
  };
  total: number;
  mean: number;
  grade: string;
}

interface PerformersData {
  assessment: Assessment;
  classroom: Classroom | null;
  subjects: Subject[];
  view_type: string;
  total_students: number;
  top_performers: Performer[];
  bottom_performers: Performer[];
}

export default function TopBottomPerformersPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;

  const [data, setData] = useState<PerformersData | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(false);

  // Filter state
  const [selectedClassroom, setSelectedClassroom] = useState<string>('');

  useEffect(() => {
    fetchClassrooms();
    fetchPerformers();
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

  const fetchPerformers = async (classroomId?: string) => {
    try {
      setLoading(true);
      let url = `/api/school/academics/assessments/${assessmentId}/top-bottom/`;

      if (classroomId) {
        url += `?classroom_id=${classroomId}`;
      }

      const response = await api.get<PerformersData>(url);
      setData(response);
    } catch (error: any) {
      console.error('Error fetching performers:', error);
      toast.error(error.message || 'Failed to fetch performers');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = () => {
    fetchPerformers(selectedClassroom);
    setShowFilterModal(false);
  };

  const handleClearFilter = () => {
    setSelectedClassroom('');
    fetchPerformers('');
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

  const handleAllReports = () => {
    toast.info('Print all reports feature coming soon!');
    setShowActionsMenu(false);
  };

  const handleBackToReports = () => {
    router.push(`/school/academics/assessments/${assessmentId}/reports`);
    setShowActionsMenu(false);
  };

  const handleViewReport = (studentId: number) => {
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
          <p>Failed to load performers data</p>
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
              <ChevronsUpDown className="w-5 h-5 text-school-primary-navy" />
              <h1 className="text-xl font-semibold text-school-primary-navy">Top & Bottom Performers</h1>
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
                  <Menu className="w-4 h-4" />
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
              <ChevronsUpDown className="w-6 h-6 text-school-primary-navy" />
              <h1 className="text-2xl font-bold text-school-primary-navy">Top & Bottom Performers</h1>
            </div>
          </div>

          {/* Assessment Info */}
          <div className="mb-3">
            <h2 className="text-base font-medium text-gray-900 mb-1">
              {data.assessment.academic_year_name} {data.assessment.level_name} {data.assessment.term_name}{' '}
              {data.assessment.is_combined ? 'Combined' : data.assessment.assessment_type_name}
            </h2>
            <p className="text-sm text-gray-700">
              {data.view_type === 'overall' ? 'All Classrooms' : data.classroom?.full_name}
              {' '}({data.total_students} students)
            </p>
          </div>

          {/* Top 5 Performers */}
          <div className="mb-6">
            <h3 className="text-sm font-semibold text-green-700 mb-2">Top 5 Performers</h3>
            <div className="bg-white border border-gray-200 rounded overflow-hidden">
              {data.top_performers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>No top performers data available</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-2 px-2 text-xs font-medium text-gray-700 sticky left-0 bg-gray-50 z-10">Name</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">ADM.NO.</th>
                        {data.view_type === 'overall' && (
                          <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Stream</th>
                        )}
                        {data.subjects.map((subject) => (
                          <th key={subject.id} className="text-center py-2 px-2 text-xs font-medium text-gray-700">
                            {subject.abbreviation}
                          </th>
                        ))}
                        <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Total</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Mean</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Grade</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-gray-700 no-print">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {data.top_performers.map((performer) => (
                        <tr key={performer.student_id} className="hover:bg-gray-50">
                          <td className="py-1.5 px-2 text-xs sticky left-0 bg-white z-10">
                            <span className="font-medium text-gray-900">
                              {data.assessment.show_ranking && (
                                <span className="text-school-primary-navy mr-1">{performer.position}</span>
                              )}
                              {performer.student_name}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-xs text-center text-gray-600">
                            {performer.admission_number}
                          </td>
                          {data.view_type === 'overall' && (
                            <td className="py-1.5 px-2 text-xs text-center text-gray-600">
                              {performer.classroom_name}
                            </td>
                          )}
                          {data.subjects.map((subject) => {
                            const subjectResult = performer.subjects[subject.id];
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
                            {performer.total}
                          </td>
                          <td className="py-1.5 px-2 text-xs text-center font-semibold text-gray-900">
                            {performer.mean}
                          </td>
                          <td className="py-1.5 px-2 text-xs text-center">
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-green-100 text-green-700 border border-green-200 font-medium">
                              {performer.grade}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-xs text-center no-print">
                            <button
                              onClick={() => handleViewReport(performer.student_id)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs text-school-primary-navy hover:bg-school-primary-navy/10 rounded"
                            >
                              <Eye className="w-3 h-3" />
                              Report
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Bottom 5 Performers */}
          <div>
            <h3 className="text-sm font-semibold text-red-700 mb-2">Bottom 5 Performers</h3>
            <div className="bg-white border border-gray-200 rounded overflow-hidden">
              {data.bottom_performers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <p>No bottom performers data available</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left py-2 px-2 text-xs font-medium text-gray-700 sticky left-0 bg-gray-50 z-10">Name</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">ADM.NO.</th>
                        {data.view_type === 'overall' && (
                          <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Stream</th>
                        )}
                        {data.subjects.map((subject) => (
                          <th key={subject.id} className="text-center py-2 px-2 text-xs font-medium text-gray-700">
                            {subject.abbreviation}
                          </th>
                        ))}
                        <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Total</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Mean</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Grade</th>
                        <th className="text-center py-2 px-2 text-xs font-medium text-gray-700 no-print">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {data.bottom_performers.map((performer) => (
                        <tr key={performer.student_id} className="hover:bg-gray-50">
                          <td className="py-1.5 px-2 text-xs sticky left-0 bg-white z-10">
                            <span className="font-medium text-gray-900">
                              {data.assessment.show_ranking && (
                                <span className="text-school-primary-navy mr-1">{performer.position}</span>
                              )}
                              {performer.student_name}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-xs text-center text-gray-600">
                            {performer.admission_number}
                          </td>
                          {data.view_type === 'overall' && (
                            <td className="py-1.5 px-2 text-xs text-center text-gray-600">
                              {performer.classroom_name}
                            </td>
                          )}
                          {data.subjects.map((subject) => {
                            const subjectResult = performer.subjects[subject.id];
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
                            {performer.total}
                          </td>
                          <td className="py-1.5 px-2 text-xs text-center font-semibold text-gray-900">
                            {performer.mean}
                          </td>
                          <td className="py-1.5 px-2 text-xs text-center">
                            <span className="inline-flex items-center px-2 py-0.5 rounded bg-red-100 text-red-700 border border-red-200 font-medium">
                              {performer.grade}
                            </span>
                          </td>
                          <td className="py-1.5 px-2 text-xs text-center no-print">
                            <button
                              onClick={() => handleViewReport(performer.student_id)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-xs text-school-primary-navy hover:bg-school-primary-navy/10 rounded"
                            >
                              <Eye className="w-3 h-3" />
                              Report
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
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
                Filter Performers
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
                    <SelectValue placeholder="Overall - All classrooms" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Overall - All classrooms</SelectItem>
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
