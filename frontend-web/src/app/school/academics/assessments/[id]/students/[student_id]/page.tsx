'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ClipboardCheck,
  MessageSquare,
  ChevronDown,
  Mail,
  Printer,
  Download,
  Menu,
  X,
  WholeWord,
  Calendar,
  Send,
  AlertTriangle,
  School,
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

interface Student {
  id: number;
  first_name: string;
  last_name: string;
  full_name: string;
  admission_number: string;
  profile_picture: string | null;
  classroom_name: string;
  fee_balance: number;
}

interface Branch {
  id: number;
  name: string;
  address: string;
  phone: string;
  email: string;
  logo_url: string | null;
  currency: string;
}

interface PerformanceData {
  total_score: number;
  mean_score: number;
  mean_points: number;
  mean_grade: string;
  class_position: string; // e.g., "1/24"
  overall_position: string; // e.g., "42/95"
}

interface SubjectResult {
  subject_code: string;
  subject_name: string;
  papers: Array<{
    paper_code: string;
    score: number;
    max_score: number;
  }>;
  total_score: number;
  grade: string;
  points: number;
  position: string; // e.g., "93/93"
  remarks: string;
  teacher_initials: string;
}

interface AssessmentOverview {
  assessment_name: string; // e.g., "T3 CAT 1"
  total: number;
  mean_grade: string;
  position: string;
}

interface LevelOverview {
  level_name: string; // e.g., "F1", "F2", "F3", "F4"
  assessments: AssessmentOverview[];
}

interface StudentReportData {
  assessment: Assessment;
  student: Student;
  branch: Branch;
  current_performance: PerformanceData;
  previous_performance: PerformanceData | null;
  subject_results: SubjectResult[];
  level_overviews: LevelOverview[];
  class_teacher_remarks: string;
  principal_remarks: string;
}

export default function StudentAssessmentReportPage() {
  const router = useRouter();
  const params = useParams();

  const assessmentId = params.id as string;
  const studentId = params.student_id as string;

  const [data, setData] = useState<StudentReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showSmsModal, setShowSmsModal] = useState(false);
  const [showActionsMenu, setShowActionsMenu] = useState(false);

  // SMS form state
  const [smsMessage, setSmsMessage] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    fetchStudentReport();
  }, [assessmentId, studentId]);

  const fetchStudentReport = async () => {
    try {
      setLoading(true);
      const response = await api.get<StudentReportData>(
        `/api/school/academics/assessments/${assessmentId}/students/${studentId}/report/`
      );
      setData(response);
    } catch (error: any) {
      console.error('Error fetching student report:', error);
      toast.error(error.message || 'Failed to fetch student report');
    } finally {
      setLoading(false);
    }
  };

  const generateSmsMessage = () => {
    if (!data) return '';

    // Format: Dear {FirstName},
    // 2025 Form 2 Term 3 Combined results for Kinan Bashi Mohamed Basha Adm. No. S2660:
    // ENG: 68 B, KIS: 4 E, MAT: 32 D-, BIO: 41 D+, CHE: 42 D+, HIS: 63 B-, CMP: 77 A-, BST: 53 C
    // Mean: 54
    // Mean Grade: C
    // Class Pos: 1/24
    // Overall Pos: 42/95
    // CALIFORNIA SECONDARY SCHOOL call +254 207 907 979

    const message = `Dear ${data.student.first_name},
${data.assessment.academic_year_name} ${data.assessment.level_name} ${data.assessment.term_name} ${data.assessment.is_combined ? 'Combined' : data.assessment.assessment_type_name} results for ${data.student.full_name} Adm. No. ${data.student.admission_number}:
ENG: 68 B, KIS: 4 E, MAT: 32 D-, BIO: 41 D+, CHE: 42 D+, HIS: 63 B-, CMP: 77 A-, BST: 53 C
Mean: 54
Mean Grade: C
Class Pos: 1/24
Overall Pos: 42/95
CALIFORNIA SECONDARY SCHOOL call +254 207 907 979`;

    return message;
  };

  useEffect(() => {
    if (showSmsModal && data) {
      setSmsMessage(generateSmsMessage());
    }
  }, [showSmsModal, data]);

  const handleOpenSmsModal = () => {
    setShowSmsModal(true);
  };

  const handleCloseSmsModal = () => {
    setShowSmsModal(false);
    setSmsMessage('');
    setShowPreview(false);
  };

  const handleSendNow = () => {
    toast.success('SMS will be sent when integration is complete!');
    handleCloseSmsModal();
  };

  const handleSendLater = () => {
    toast.info('Schedule SMS feature coming soon!');
  };

  const handleMail = () => {
    toast.info('Email feature coming soon!');
    setShowActionsMenu(false);
  };

  const handlePrint = () => {
    window.print();
    setShowActionsMenu(false);
  };

  const handleDownload = () => {
    toast.info('Download feature coming soon!');
    setShowActionsMenu(false);
  };

  const handleAllStudents = () => {
    router.push(`/school/academics/assessments/${assessmentId}/reports/students`);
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
          <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-red-500" />
          <p>Failed to load student report</p>
        </div>
      </A4Container>
    );
  }

  const characterCount = smsMessage.length;

  return (
    <>
      <A4Container>
        {/* Header */}
        <div className="flex items-center justify-between mb-2 no-print">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-school-primary-navy" />
            <h1 className="text-base font-semibold text-school-primary-navy">Assessment Report</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenSmsModal}
              className="flex items-center gap-2 px-3 py-1.5 text-sm bg-white border border-gray-300 rounded hover:bg-gray-50"
            >
              <MessageSquare className="w-4 h-4" />
              SMS Results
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
                      onClick={handleMail}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Mail</span>
                    </button>
                    <button
                      onClick={handlePrint}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                    >
                      <Printer className="w-4 h-4" />
                      <span>Print</span>
                    </button>
                    <button
                      onClick={handleDownload}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download</span>
                    </button>
                    <button
                      onClick={handleAllStudents}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm text-gray-700"
                    >
                      <Menu className="w-4 h-4" />
                      <span>All Students</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Report Card */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          {/* Report Header */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 border-b border-school-primary-navy">
            <div className="flex items-start justify-between">
              {/* Left side - School Info */}
              <div className="flex items-start gap-2">
                {/* School Logo */}
                <div className="flex-shrink-0">
                  {data.branch.logo_url ? (
                    <img
                      src={data.branch.logo_url}
                      alt={data.branch.name}
                      className="w-12 h-12 object-contain rounded bg-white p-1 border border-gray-200"
                    />
                  ) : (
                    <div className="w-12 h-12 bg-white rounded border border-school-primary-navy flex items-center justify-center">
                      <School className="w-6 h-6 text-school-primary-navy" />
                    </div>
                  )}
                </div>

                {/* School Details */}
                <div>
                  <h2 className="text-sm font-bold text-school-primary-navy mb-0.5">
                    {data.branch.name}
                  </h2>
                  <p className="text-[10px] text-gray-700 leading-tight">
                    {data.branch.address}
                  </p>
                  <p className="text-[10px] text-gray-700 leading-tight">
                    {data.branch.phone} | {data.branch.email}
                  </p>
                </div>
              </div>

              {/* Right side - Report Title */}
              <div className="text-right">
                <h1 className="text-base font-bold text-school-primary-navy mb-1">
                  ASSESSMENT REPORT
                </h1>
                <p className="text-xs font-semibold text-gray-700">
                  {data.assessment.academic_year_name} {data.assessment.level_name} {data.assessment.term_name}
                </p>
                <p className="text-[10px] text-gray-600">
                  {data.assessment.is_combined ? 'Combined Assessment' : data.assessment.assessment_type_name}
                </p>
              </div>
            </div>
          </div>

          {/* Student Details Section */}
          <div className="bg-gradient-to-r from-slate-50 to-gray-50 p-3 border-b border-gray-200">
            <div className="grid grid-cols-3 gap-3">
              {/* Left Column - Photo and Name */}
              <div className="flex items-start gap-2">
                {/* Student Photo */}
                <div className="flex-shrink-0">
                  {data.student.profile_picture ? (
                    <img
                      src={data.student.profile_picture}
                      alt={data.student.full_name}
                      className="w-16 h-16 object-cover rounded border border-school-primary-navy"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-gray-200 rounded border border-school-primary-navy flex items-center justify-center">
                      <span className="text-xl font-bold text-gray-400">
                        {data.student.first_name.charAt(0)}{data.student.last_name.charAt(0)}
                      </span>
                    </div>
                  )}
                </div>

                {/* Name and Classroom */}
                <div className="flex-1">
                  <p className="text-[10px] font-medium text-gray-600 mb-0.5">Name</p>
                  <p className="text-xs font-bold text-gray-900 mb-2">
                    {data.student.full_name}
                  </p>

                  <p className="text-[10px] font-medium text-gray-600 mb-0.5">Classroom</p>
                  <p className="text-xs font-semibold text-gray-900">
                    {data.student.classroom_name}
                  </p>
                </div>
              </div>

              {/* Middle Column - Admission & Fee Balance */}
              <div>
                <p className="text-[10px] font-medium text-gray-600 mb-0.5">Admission Number</p>
                <p className="text-xs font-bold text-gray-900 mb-2">
                  {data.student.admission_number}
                </p>

                <p className="text-[10px] font-medium text-gray-600 mb-0.5">Fee Balance</p>
                <p className="text-xs font-semibold text-gray-900">
                  {data.branch.currency} {data.student.fee_balance.toFixed(2)}
                </p>
              </div>

              {/* Right Column - Attendance & Discipline */}
              <div>
                <p className="text-[10px] font-medium text-gray-600 mb-0.5">Attendance</p>
                <p className="text-xs text-gray-500 mb-2">-</p>

                <p className="text-[10px] font-medium text-gray-600 mb-0.5">Discipline</p>
                <p className="text-xs text-gray-500">-</p>
              </div>
            </div>
          </div>

          {/* Assessment Performance Comparison */}
          {data.current_performance && (
          <div className="px-3 pt-3 pb-2">
            <div className="border border-school-primary-navy rounded-lg overflow-hidden">
              {/* Header Row */}
              <div className="grid grid-cols-7 bg-school-primary-navy text-white">
                <div className="px-1.5 py-1 font-semibold text-[10px] border-r border-white/20">
                  Assessment Performance
                </div>
                <div className="px-1.5 py-1 font-semibold text-[10px] text-center border-r border-white/20">
                  Total Score
                </div>
                <div className="px-1.5 py-1 font-semibold text-[10px] text-center border-r border-white/20">
                  Mean Score
                </div>
                <div className="px-1.5 py-1 font-semibold text-[10px] text-center border-r border-white/20">
                  Mean Points
                </div>
                <div className="px-1.5 py-1 font-semibold text-[10px] text-center border-r border-white/20">
                  Mean Grade
                </div>
                <div className="px-1.5 py-1 font-semibold text-[10px] text-center border-r border-white/20">
                  Class Pos.
                </div>
                <div className="px-1.5 py-1 font-semibold text-[10px] text-center">
                  Overall Pos.
                </div>
              </div>

              {/* Current Performance Row */}
              <div className="grid grid-cols-7 bg-white border-b border-school-primary-navy">
                <div className="px-1.5 py-1 font-semibold text-[10px] text-gray-900 border-r border-school-primary-navy">
                  Current:
                </div>
                <div className="px-1.5 py-1 text-[10px] text-center font-medium text-gray-900 border-r border-gray-200">
                  {data.current_performance.total_score}
                </div>
                <div className="px-1.5 py-1 text-[10px] text-center font-medium text-gray-900 border-r border-gray-200">
                  {data.current_performance.mean_score.toFixed(2)}
                </div>
                <div className="px-1.5 py-1 text-[10px] text-center font-medium text-gray-900 border-r border-gray-200">
                  {data.current_performance.mean_points.toFixed(2)}
                </div>
                <div className="px-1.5 py-1 text-[10px] text-center font-semibold text-gray-900 border-r border-gray-200">
                  {data.current_performance.mean_grade}
                </div>
                <div className="px-1.5 py-1 text-[10px] text-center font-medium text-gray-900 border-r border-gray-200">
                  {data.current_performance.class_position}
                </div>
                <div className="px-1.5 py-1 text-[10px] text-center font-medium text-gray-900">
                  {data.current_performance.overall_position}
                </div>
              </div>

              {/* Previous Performance Row */}
              {data.previous_performance && (
                <div className="grid grid-cols-7 bg-white border-b border-school-primary-navy">
                  <div className="px-1.5 py-1 font-semibold text-[10px] text-gray-900 border-r border-school-primary-navy">
                    Previous:
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center font-medium text-gray-900 border-r border-gray-200">
                    {data.previous_performance.total_score}
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center font-medium text-gray-900 border-r border-gray-200">
                    {data.previous_performance.mean_score.toFixed(2)}
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center font-medium text-gray-900 border-r border-gray-200">
                    {data.previous_performance.mean_points.toFixed(2)}
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center font-semibold text-gray-900 border-r border-gray-200">
                    {data.previous_performance.mean_grade}
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center font-medium text-gray-900 border-r border-gray-200">
                    {data.previous_performance.class_position}
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center font-medium text-gray-900">
                    {data.previous_performance.overall_position}
                  </div>
                </div>
              )}

              {/* Value Addition Row */}
              {data.previous_performance && (
                <div className="grid grid-cols-7 bg-gradient-to-r from-blue-50 to-indigo-50">
                  <div className="px-1.5 py-1 font-semibold text-[10px] text-gray-900 border-r border-school-primary-navy">
                    Value Addition:
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center font-bold border-r border-gray-200">
                    <span className={
                      data.current_performance.total_score - data.previous_performance.total_score > 0
                        ? 'text-green-600'
                        : data.current_performance.total_score - data.previous_performance.total_score < 0
                        ? 'text-red-600'
                        : 'text-gray-600'
                    }>
                      {data.current_performance.total_score - data.previous_performance.total_score > 0 ? '+' : ''}
                      {(data.current_performance.total_score - data.previous_performance.total_score).toFixed(0)}
                    </span>
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center font-bold border-r border-gray-200">
                    <span className={
                      data.current_performance.mean_score - data.previous_performance.mean_score > 0
                        ? 'text-green-600'
                        : data.current_performance.mean_score - data.previous_performance.mean_score < 0
                        ? 'text-red-600'
                        : 'text-gray-600'
                    }>
                      {data.current_performance.mean_score - data.previous_performance.mean_score > 0 ? '+' : ''}
                      {(data.current_performance.mean_score - data.previous_performance.mean_score).toFixed(2)}
                    </span>
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center font-bold border-r border-gray-200">
                    <span className={
                      data.current_performance.mean_points - data.previous_performance.mean_points > 0
                        ? 'text-green-600'
                        : data.current_performance.mean_points - data.previous_performance.mean_points < 0
                        ? 'text-red-600'
                        : 'text-gray-600'
                    }>
                      {data.current_performance.mean_points - data.previous_performance.mean_points > 0 ? '+' : ''}
                      {(data.current_performance.mean_points - data.previous_performance.mean_points).toFixed(2)}
                    </span>
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center border-r border-gray-200">
                    <span className="text-gray-400">-</span>
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center border-r border-gray-200">
                    <span className="text-gray-400">-</span>
                  </div>
                  <div className="px-1.5 py-1 text-[10px] text-center">
                    <span className="text-gray-400">-</span>
                  </div>
                </div>
              )}
            </div>
          </div>
          )}

          {/* Subjects and Grades Table */}
          {data.subject_results && data.subject_results.length > 0 && (
          <div className="px-3 pb-3 pt-2">
            <div className="bg-white border border-school-primary-navy rounded-lg overflow-hidden">
              <table className="w-full">
                {/* Table Header */}
                <thead>
                  <tr className="bg-school-primary-navy text-white">
                    <th className="px-1 py-0.5 text-[10px] font-semibold text-left border-r border-white/20">Code</th>
                    <th className="px-1 py-0.5 text-[10px] font-semibold text-left border-r border-white/20">Subject</th>
                    <th className="px-1 py-0.5 text-[10px] font-semibold text-center border-r border-white/20">Results</th>
                    <th className="px-1 py-0.5 text-[10px] font-semibold text-center border-r border-white/20">Score</th>
                    <th className="px-1 py-0.5 text-[10px] font-semibold text-center border-r border-white/20">Grade</th>
                    <th className="px-1 py-0.5 text-[10px] font-semibold text-center border-r border-white/20">Points</th>
                    <th className="px-1 py-0.5 text-[10px] font-semibold text-center border-r border-white/20">Pos.</th>
                    <th className="px-1 py-0.5 text-[10px] font-semibold text-left border-r border-white/20">Remarks</th>
                    <th className="px-1 py-0.5 text-[10px] font-semibold text-center">Teacher</th>
                  </tr>
                </thead>

                {/* Table Body */}
                <tbody>
                  {data.subject_results.map((subject, index) => (
                    <tr key={index} className="border-b border-gray-300 hover:bg-gray-50">
                      {/* Code */}
                      <td className="px-1 py-0.5 text-[10px] font-semibold text-gray-900 border-r border-gray-200">
                        {subject.subject_code}
                      </td>

                      {/* Subject Name */}
                      <td className="px-1 py-0.5 text-[10px] font-medium text-gray-900 border-r border-gray-200">
                        {subject.subject_name}
                      </td>

                      {/* Results (Papers) */}
                      <td className="px-1 py-0.5 border-r border-gray-200">
                        <div className="flex flex-col items-center gap-0">
                          {subject.papers.map((paper, pIndex) => (
                            <div key={pIndex} className="text-[9px] text-gray-700 leading-tight">
                              {paper.paper_code}
                            </div>
                          ))}
                        </div>
                      </td>

                      {/* Score */}
                      <td className="px-1 py-0.5 border-r border-gray-200">
                        <div className="flex flex-col items-center gap-0">
                          {subject.papers.map((paper, pIndex) => (
                            <div key={pIndex} className="text-[9px] text-gray-700 leading-tight">
                              {paper.score}/{paper.max_score}
                            </div>
                          ))}
                          <div className="text-[9px] font-bold text-gray-900 pt-0.5 border-t border-gray-300 leading-tight">
                            {subject.total_score}
                          </div>
                        </div>
                      </td>

                      {/* Grade */}
                      <td className="px-1 py-0.5 text-center border-r border-gray-200">
                        <span className="inline-flex items-center px-1 py-0.5 rounded bg-green-100 text-green-700 border border-green-200 font-bold text-[9px]">
                          {subject.grade}
                        </span>
                      </td>

                      {/* Points */}
                      <td className="px-1 py-0.5 text-[10px] font-semibold text-center text-gray-900 border-r border-gray-200">
                        {subject.points}
                      </td>

                      {/* Position */}
                      <td className="px-1 py-0.5 text-[10px] font-medium text-center text-gray-700 border-r border-gray-200">
                        {subject.position}
                      </td>

                      {/* Remarks */}
                      <td className="px-1 py-0.5 text-[10px] text-gray-700 border-r border-gray-200">
                        {subject.remarks}
                      </td>

                      {/* Teacher Initials */}
                      <td className="px-1 py-0.5 text-[10px] font-semibold text-center text-gray-900">
                        {subject.teacher_initials}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          )}

          {/* Results Overview */}
          {data.level_overviews && data.level_overviews.length > 0 && (
          <div className="px-3 pb-2 pt-2">
            <div className="border border-school-primary-navy rounded-lg overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-school-primary-navy text-white">
                    <th className="px-1.5 py-1 text-[10px] font-semibold text-left border-r border-white/20">Level</th>
                    <th className="px-1.5 py-1 text-[10px] font-semibold text-left border-r border-white/20">Assessment</th>
                    <th className="px-1.5 py-1 text-[10px] font-semibold text-center border-r border-white/20">TOT</th>
                    <th className="px-1.5 py-1 text-[10px] font-semibold text-center border-r border-white/20">MG</th>
                    <th className="px-1.5 py-1 text-[10px] font-semibold text-center">POS</th>
                  </tr>
                </thead>
                <tbody>
                  {data.level_overviews.map((level, levelIndex) => (
                    <React.Fragment key={levelIndex}>
                      {level.assessments.map((assessment, assessmentIndex) => (
                        <tr key={assessmentIndex} className="border-b border-gray-200 hover:bg-gray-50">
                          {/* Level name - only show on first row of each level */}
                          {assessmentIndex === 0 ? (
                            <td
                              rowSpan={level.assessments.length}
                              className="px-1.5 py-0.5 text-[10px] font-bold text-school-primary-navy border-r border-gray-200 align-top"
                            >
                              {level.level_name}
                            </td>
                          ) : null}

                          {/* Assessment name */}
                          <td className="px-1.5 py-0.5 text-[10px] text-gray-900 border-r border-gray-200">
                            {assessment.assessment_name}
                          </td>

                          {/* Total */}
                          <td className="px-1.5 py-0.5 text-[10px] text-center text-gray-900 border-r border-gray-200">
                            {assessment.total.toFixed(0)}
                          </td>

                          {/* Mean Grade */}
                          <td className="px-1.5 py-0.5 text-[10px] text-center font-semibold text-gray-900 border-r border-gray-200">
                            {assessment.mean_grade}
                          </td>

                          {/* Position */}
                          <td className="px-1.5 py-0.5 text-[10px] text-center text-gray-700">
                            {assessment.position}
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          )}

          {/* Footer - Teacher and Principal Remarks */}
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-3 border-t border-school-primary-navy mt-3">
            {/* Class Teacher Remarks */}
            <div className="grid grid-cols-12 gap-3 mb-3">
              <div className="col-span-9">
                <p className="text-[10px] font-bold text-school-primary-navy mb-1">Class Teacher Remarks:</p>
                <p className="text-[10px] text-gray-800 italic">
                  {data.class_teacher_remarks || '-'}
                </p>
              </div>
              <div className="col-span-3">
                <p className="text-[10px] font-bold text-school-primary-navy mb-1">Signature:</p>
                <div className="border-b border-gray-600 mt-4"></div>
              </div>
            </div>

            {/* Principal Remarks */}
            <div className="grid grid-cols-12 gap-3">
              <div className="col-span-9">
                <p className="text-[10px] font-bold text-school-primary-navy mb-1">Principal Remarks:</p>
                <p className="text-[10px] text-gray-800 italic">
                  {data.principal_remarks || '-'}
                </p>
              </div>
              <div className="col-span-3">
                <p className="text-[10px] font-bold text-school-primary-navy mb-1">Signature:</p>
                <div className="border-b border-gray-600 mt-4"></div>
              </div>
            </div>
          </div>
        </div>
      </A4Container>

      {/* SMS Modal */}
      {showSmsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={handleCloseSmsModal}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-6 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Send SMS</h2>
              <button
                type="button"
                onClick={handleCloseSmsModal}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Recipients */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Recipients
                </label>
                <div className="px-3 py-2 bg-gray-50 border border-gray-300 rounded-md text-sm text-gray-700">
                  {data.student.full_name} (Student)
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Auto-selected based on student report
                </p>
              </div>

              {/* Message */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Message
                </label>
                <textarea
                  value={smsMessage}
                  onChange={(e) => setSmsMessage(e.target.value)}
                  rows={10}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent font-mono"
                  placeholder="Type your message here..."
                />
              </div>

              {/* Character count and Preview */}
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <WholeWord className="w-4 h-4" />
                  <span>{characterCount} characters</span>
                </div>
                <button
                  onClick={() => setShowPreview(!showPreview)}
                  className="text-sm text-school-primary-navy hover:underline"
                >
                  {showPreview ? 'Hide Preview' : 'Preview'}
                </button>
              </div>

              {/* Preview */}
              {showPreview && (
                <div className="p-4 bg-gray-50 border border-gray-200 rounded-md">
                  <p className="text-xs font-medium text-gray-700 mb-2">Message Preview:</p>
                  <div className="text-sm text-gray-900 whitespace-pre-wrap font-mono">
                    {smsMessage}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-between gap-2">
              <button
                onClick={handleSendLater}
                className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <Calendar className="w-4 h-4" />
                Send Later?
              </button>
              <button
                onClick={handleSendNow}
                className="flex items-center gap-2 px-4 py-2 text-sm text-white rounded-lg hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#1E293B' }}
              >
                <Send className="w-4 h-4" />
                Send Now
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
