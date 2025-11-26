'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowDownWideNarrow,
  Funnel,
  ChevronDown,
  Printer,
  Download,
  Menu,
  AlertTriangle,
  X,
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
  mean_score: number;
  mean_grade: string;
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
  const [selectedClassroom, setSelectedClassroom] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('');

  useEffect(() => {
    fetchClassrooms();
    fetchSubjects();
  }, [assessmentId]);

  useEffect(() => {
    // Fetch ranking once subjects are loaded
    if (subjects.length > 0 && !selectedSubject) {
      setSelectedSubject(subjects[0].id.toString());
      fetchSubjectRanking(subjects[0].id.toString(), 'all');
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

  const fetchSubjectRanking = async (subjectId: string, classroomId: string) => {
    if (!subjectId) return;

    try {
      setLoading(true);
      let url = `/api/school/academics/assessments/${assessmentId}/subject-ranking/`;
      const params = new URLSearchParams();

      params.append('subject_id', subjectId);
      if (classroomId && classroomId !== 'all') {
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
      setSelectedClassroom('all');
      fetchSubjectRanking(subjects[0].id.toString(), 'all');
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

  const handleBackToReports = () => {
    router.push(`/school/academics/assessments/${assessmentId}/reports`);
    setShowActionsMenu(false);
  };

  // Get color for grade badge
  const getGradeColor = (grade: string) => {
    const gradeUpper = grade.toUpperCase();
    if (gradeUpper === 'A' || gradeUpper === 'A+' || gradeUpper === 'A-') return 'bg-green-100 text-green-700 border-green-200';
    if (gradeUpper === 'B' || gradeUpper === 'B+' || gradeUpper === 'B-') return 'bg-blue-100 text-blue-700 border-blue-200';
    if (gradeUpper === 'C' || gradeUpper === 'C+' || gradeUpper === 'C-') return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    if (gradeUpper === 'D' || gradeUpper === 'D+' || gradeUpper === 'D-') return 'bg-orange-100 text-orange-700 border-orange-200';
    if (gradeUpper === 'E' || gradeUpper === 'F') return 'bg-red-100 text-red-700 border-red-200';
    return 'bg-gray-100 text-gray-700 border-gray-200';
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
          {/* Header */}
          <div className="flex items-center justify-between mb-4 no-print">
            <div className="flex items-center gap-2">
              <ArrowDownWideNarrow className="w-5 h-5 text-school-primary-navy" />
              <h1 className="text-xl font-semibold text-school-primary-navy">Subject Ranking</h1>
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
              <ArrowDownWideNarrow className="w-6 h-6 text-school-primary-navy" />
              <h1 className="text-2xl font-bold text-school-primary-navy">Subject Ranking</h1>
            </div>
          </div>

          {/* Assessment Info - Same style as classroom results */}
          <div className="mb-3">
            <h2 className="text-base font-medium text-gray-900 mb-1">
              {data.assessment.academic_year_name} {data.assessment.level_name} {data.assessment.term_name}{' '}
              {data.assessment.is_combined ? 'Combined' : data.assessment.assessment_type_name}
            </h2>
            <p className="text-sm text-gray-700">
              <span className="font-medium">Subject:</span> {data.subject.code} {data.subject.name}
              {data.classroom && <span> • {data.classroom.full_name}</span>}
              {!data.classroom && <span> • All Classrooms</span>}
              {' '}({data.total_students} students)
            </p>
          </div>

          {/* Subject Ranking Table */}
          <div className="bg-white border border-gray-200 rounded overflow-hidden">
            {data.rankings.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-30" />
                <p>No ranking data available</p>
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
                      {data.view_type === 'overall' && (
                        <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Stream</th>
                      )}
                      <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Result</th>
                      <th className="text-center py-2 px-2 text-xs font-medium text-gray-700">Grade</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {data.rankings.map((student) => (
                      <tr key={student.student_id} className="hover:bg-gray-50">
                        <td className="py-1.5 px-2 text-xs sticky left-0 bg-white z-10">
                          <span className="font-medium text-gray-900">
                            <span className="text-school-primary-navy mr-1">{student.rank}</span>
                            {student.student_name}
                          </span>
                        </td>
                        <td className="py-1.5 px-2 text-xs text-center text-gray-600">
                          {student.admission_number}
                        </td>
                        {data.view_type === 'overall' && (
                          <td className="py-1.5 px-2 text-xs text-center text-gray-600">
                            {student.classroom_name}
                          </td>
                        )}
                        <td className="py-1.5 px-2 text-xs text-center font-semibold text-gray-900">
                          {student.score}
                        </td>
                        <td className="py-1.5 px-2 text-xs text-center">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded border font-medium ${getGradeColor(student.grade)}`}>
                            {student.grade}
                          </span>
                        </td>
                      </tr>
                    ))}

                    {/* Average Row */}
                    <tr className="bg-school-primary-navy/5 font-semibold border-t-2 border-school-primary-navy">
                      <td className="py-1.5 px-2 text-xs sticky left-0 bg-school-primary-navy/5 z-10">
                        <span className="font-bold text-school-primary-navy">Average</span>
                      </td>
                      <td className="py-1.5 px-2 text-xs text-center text-gray-600">-</td>
                      {data.view_type === 'overall' && (
                        <td className="py-1.5 px-2 text-xs text-center text-gray-600">-</td>
                      )}
                      <td className="py-1.5 px-2 text-xs text-center font-bold text-school-primary-navy">
                        {data.mean_score?.toFixed(2) || '0.00'}
                      </td>
                      <td className="py-1.5 px-2 text-xs text-center">
                        <span className="inline-flex items-center px-2 py-0.5 rounded bg-school-primary-navy text-white font-bold">
                          {data.mean_grade || '-'}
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
              {/* Subject Filter */}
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
                        {subject.code} {subject.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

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
                    <SelectItem value="all">All classrooms (Overall)</SelectItem>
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
