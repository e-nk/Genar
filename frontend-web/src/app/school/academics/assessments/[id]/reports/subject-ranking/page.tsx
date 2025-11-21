'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowDownWideNarrow,
  Funnel,
  ChevronDown,
  Printer,
  Download,
  FileText,
  School,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import { Button } from '@/components/ui/button';
import { X } from 'lucide-react';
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
  name: string;
  abbreviation: string;
}

interface StudentRanking {
  rank: number;
  student_id: number;
  student_name: string;
  admission_number: string;
  classroom_name: string;
  score: number;
  grade: string;
}

interface SubjectRankingData {
  assessment: Assessment;
  subject: Subject;
  classroom: Classroom | null;
  view_type: 'overall' | 'classroom';
  rankings: StudentRanking[];
  total_students: number;
}

export default function SubjectRankingPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;

  const [data, setData] = useState<SubjectRankingData | null>(null);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(false);

  // Filter state
  const [selectedClassroom, setSelectedClassroom] = useState<string>('');
  const [selectedSubject, setSelectedSubject] = useState<string>('');

  useEffect(() => {
    fetchClassrooms();
    fetchSubjects();
  }, [assessmentId]);

  useEffect(() => {
    // Fetch ranking once subjects are loaded
    if (subjects.length > 0 && !selectedSubject) {
      setSelectedSubject(subjects[0].id.toString());
      fetchSubjectRanking(subjects[0].id.toString(), '');
    }
  }, [subjects]);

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
      // Extract unique subjects from papers
      const uniqueSubjects = new Map<number, Subject>();
      response.papers?.forEach((paper: any) => {
        if (!uniqueSubjects.has(paper.subject)) {
          uniqueSubjects.set(paper.subject, {
            id: paper.subject,
            name: paper.subject_name,
            abbreviation: paper.subject_abbreviation,
          });
        }
      });
      setSubjects(Array.from(uniqueSubjects.values()));
    } catch (error: any) {
      console.error('Error fetching subjects:', error);
    }
  };

  const fetchSubjectRanking = async (subjectId: string, classroomId: string) => {
    if (!subjectId) return;

    try {
      setLoading(true);
      let url = `/api/school/academics/assessments/${assessmentId}/subject-ranking/`;
      const params = new URLSearchParams();

      params.append('subject_id', subjectId);
      if (classroomId) {
        params.append('classroom_id', classroomId);
      }

      url += `?${params.toString()}`;

      const response = await api.get<SubjectRankingData>(url);
      setData(response);
    } catch (error: any) {
      console.error('Error fetching subject ranking:', error);
      toast.error(error.message || 'Failed to fetch subject ranking');
    } finally {
      setLoading(false);
    }
  };

  const handleApplyFilter = () => {
    if (!selectedSubject) {
      toast.error('Please select a subject');
      return;
    }
    fetchSubjectRanking(selectedSubject, selectedClassroom);
    setShowFilterModal(false);
  };

  const handleClearFilter = () => {
    if (subjects.length > 0) {
      setSelectedSubject(subjects[0].id.toString());
      setSelectedClassroom('');
      fetchSubjectRanking(subjects[0].id.toString(), '');
    }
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
          <p>Failed to load subject ranking</p>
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
                <ArrowDownWideNarrow className="w-6 h-6 text-gray-700" />
                <h1 className="text-2xl font-bold text-gray-900">Subject Ranking</h1>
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
                        onClick={handleDownload}
                        className="flex items-center gap-2 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                      >
                        <Download className="w-4 h-4" />
                        Download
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

            {/* View Type and Subject Info */}
            <div className="flex items-center gap-3 text-lg font-semibold text-gray-900">
              <span>{data.view_type === 'overall' ? 'Overall' : data.classroom?.full_name}</span>
              <span className="text-gray-400">•</span>
              <span className="text-school-primary-navy">{data.subject.name}</span>
            </div>

            {/* Subject Ranking Table */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="border-b border-gray-200 bg-gray-50">
                    <tr>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Rank</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Name</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Adm. No.</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Stream</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Result</th>
                      <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data.rankings.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-gray-500 text-xs">
                          No ranking data available
                        </td>
                      </tr>
                    ) : (
                      data.rankings.map((student) => (
                        <tr key={student.student_id} className="hover:bg-gray-50">
                          <td className="py-2 px-3 text-xs font-bold text-gray-900">{student.rank}</td>
                          <td className="py-2 px-3 text-xs text-gray-700">{student.student_name}</td>
                          <td className="py-2 px-3 text-xs text-gray-700">{student.admission_number}</td>
                          <td className="py-2 px-3 text-xs text-gray-700">{student.classroom_name}</td>
                          <td className="py-2 px-3 text-xs font-semibold text-gray-900">{student.score}</td>
                          <td className="py-2 px-3 text-xs font-bold text-school-primary-navy">{student.grade}</td>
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
                Filter Subject Ranking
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
              {/* Classroom Filter - First */}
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

              {/* Subject Filter - Second */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Subject <span className="text-red-500">*</span>
                </label>
                <Select value={selectedSubject} onValueChange={setSelectedSubject}>
                  <SelectTrigger className="w-full h-11">
                    <SelectValue placeholder="Select subject" />
                  </SelectTrigger>
                  <SelectContent>
                    {subjects.map((subject) => (
                      <SelectItem key={subject.id} value={subject.id.toString()}>
                        {subject.name}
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
