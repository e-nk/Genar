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
}

interface Classroom {
  id: number;
  name: string;
  full_name: string;
}

interface SubjectScore {
  subject_abbreviation: string;
  score: number | string;
}

interface Performer {
  student_id: number;
  student_name: string;
  admission_number: string;
  subjects: SubjectScore[];
  total: number;
  mean: number;
  grade: string;
}

interface PerformersData {
  assessment: Assessment;
  classroom: Classroom | null;
  view_type: string;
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
          <div className="space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <ChevronsUpDown className="w-6 h-6 text-gray-700" />
                <h1 className="text-2xl font-bold text-gray-900">Top & Bottom Performers</h1>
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
                    <Menu className="w-4 h-4" />
                    Actions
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
                        onClick={handleDownload}
                        className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <Download className="w-4 h-4" />
                        Download
                      </button>
                      <button
                        onClick={handleAllReports}
                        className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <FileText className="w-4 h-4" />
                        All Report & Analysis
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

            {/* View Type */}
            <div className="text-lg font-semibold text-gray-900">
              {data.view_type === 'overall' ? 'Overall' : data.classroom?.full_name}
            </div>

            {/* Top 5 Performers */}
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-gray-900">Top 5</h3>
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-gray-200 bg-gray-50">
                      <tr>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Name</th>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Adm. No.</th>
                        {data.top_performers.length > 0 &&
                          data.top_performers[0].subjects.map((subject, idx) => (
                            <th key={idx} className="text-center py-2 px-2 text-xs font-bold text-gray-700">
                              {subject.subject_abbreviation}
                            </th>
                          ))}
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Total</th>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Mean</th>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Grade</th>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700 no-print">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {data.top_performers.length === 0 ? (
                        <tr>
                          <td colSpan={100} className="text-center py-8 text-gray-500 text-xs">
                            No top performers data available
                          </td>
                        </tr>
                      ) : (
                        data.top_performers.map((performer, idx) => (
                          <tr key={idx} className="hover:bg-gray-50">
                            <td className="py-2 px-3 text-xs text-gray-900">{performer.student_name}</td>
                            <td className="py-2 px-3 text-xs text-gray-700">{performer.admission_number}</td>
                            {performer.subjects.map((subject, subIdx) => (
                              <td key={subIdx} className="py-2 px-2 text-xs text-center text-gray-700">
                                {subject.score}
                              </td>
                            ))}
                            <td className="py-2 px-3 text-xs font-semibold text-gray-900">{performer.total}</td>
                            <td className="py-2 px-3 text-xs text-gray-900">{performer.mean.toFixed(1)}</td>
                            <td className="py-2 px-3 text-xs font-bold text-school-primary-navy">{performer.grade}</td>
                            <td className="py-2 px-3 text-xs no-print">
                              <button
                                onClick={() => handleViewReport(performer.student_id)}
                                className="inline-flex items-center gap-1 text-school-primary-navy hover:underline"
                              >
                                <Eye className="w-3 h-3" />
                                Report
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Bottom 5 Performers */}
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-gray-900">Bottom 5</h3>
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="border-b border-gray-200 bg-gray-50">
                      <tr>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Name</th>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Adm. No.</th>
                        {data.bottom_performers.length > 0 &&
                          data.bottom_performers[0].subjects.map((subject, idx) => (
                            <th key={idx} className="text-center py-2 px-2 text-xs font-bold text-gray-700">
                              {subject.subject_abbreviation}
                            </th>
                          ))}
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Total</th>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Mean</th>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Grade</th>
                        <th className="text-left py-2 px-3 text-xs font-bold text-gray-700 no-print">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {data.bottom_performers.length === 0 ? (
                        <tr>
                          <td colSpan={100} className="text-center py-8 text-gray-500 text-xs">
                            No bottom performers data available
                          </td>
                        </tr>
                      ) : (
                        data.bottom_performers.map((performer, idx) => (
                          <tr key={idx} className="hover:bg-gray-50">
                            <td className="py-2 px-3 text-xs text-gray-900">{performer.student_name}</td>
                            <td className="py-2 px-3 text-xs text-gray-700">{performer.admission_number}</td>
                            {performer.subjects.map((subject, subIdx) => (
                              <td key={subIdx} className="py-2 px-2 text-xs text-center text-gray-700">
                                {subject.score}
                              </td>
                            ))}
                            <td className="py-2 px-3 text-xs font-semibold text-gray-900">{performer.total}</td>
                            <td className="py-2 px-3 text-xs text-gray-900">{performer.mean.toFixed(1)}</td>
                            <td className="py-2 px-3 text-xs font-bold text-school-primary-navy">{performer.grade}</td>
                            <td className="py-2 px-3 text-xs no-print">
                              <button
                                onClick={() => handleViewReport(performer.student_id)}
                                className="inline-flex items-center gap-1 text-school-primary-navy hover:underline"
                              >
                                <Eye className="w-3 h-3" />
                                Report
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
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
