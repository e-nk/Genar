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
  hide_parent_remarks: boolean;
  hide_paper_results: boolean;
  hide_previous_assessment: boolean;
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
  assessment_name: string;
  total_score: number;
  mean_score: number;
  mean_points: number;
  mean_grade: string;
  class_position: string;
  overall_position: string;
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
  position: string;
  remarks: string;
  teacher_initials: string;
  is_retake?: boolean;
}

interface AssessmentOverview {
  assessment_name: string;
  total: number;
  mean_grade: string;
  position: string;
}

interface LevelOverview {
  level_name: string;
  assessments: AssessmentOverview[];
}

interface ResultsOverviewItem {
  level_abbr: string;
  assessment_abbr: string;
  total: number;
  mean_grade: string;
  position: number;
  total_students: number;
}

interface StudentReportData {
  assessment: Assessment;
  student: Student;
  branch: Branch;
  current_performance: PerformanceData;
  previous_performance: PerformanceData | null;
  subject_results: SubjectResult[];
  level_overviews: LevelOverview[];
  results_overview: ResultsOverviewItem[];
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
  const [showEmailModal, setShowEmailModal] = useState(false);
  // SMS form state
  const [smsMessage, setSmsMessage] = useState('');
  const [showPreview, setShowPreview] = useState(false);

  // Email form state
  const [emailRecipients, setEmailRecipients] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('');
  const [recipientSearch, setRecipientSearch] = useState('');
  const [selectedRecipients, setSelectedRecipients] = useState<Array<{email: string, name: string}>>([]);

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

    const message = `Dear ${data.student.first_name},
${data.assessment.academic_year_name} ${data.assessment.level_name} ${data.assessment.term_name} ${data.assessment.is_combined ? 'Combined' : data.assessment.assessment_type_name} results for ${data.student.full_name} Adm. No. ${data.student.admission_number}:
ENG: 68 B, KIS: 4 E, MAT: 32 D-, BIO: 41 D+, CHE: 42 D+, HIS: 63 B-, CMP: 77 A-, BST: 53 C
Mean: 54
Mean Grade: C
Class Pos: 1/24
Overall Pos: 42/95
${data.branch.name} call ${data.branch.phone}`;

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

  const generateEmailSubject = () => {
    if (!data) return '';
    return `Assessment Report for ${data.student.admission_number} ${data.student.full_name} from ${data.branch.name.toUpperCase()}`;
  };

  const handleOpenEmailModal = () => {
    setShowActionsMenu(false);
    setEmailSubject(generateEmailSubject());
    setEmailMessage('');
    setRecipientSearch('');
    setSelectedRecipients([]);
    setShowEmailModal(true);
  };

  const handleCloseEmailModal = () => {
    setShowEmailModal(false);
    setEmailSubject('');
    setEmailMessage('');
    setRecipientSearch('');
    setSelectedRecipients([]);
  };

  const handleAddRecipient = () => {
    if (recipientSearch && recipientSearch.includes('@')) {
      const newRecipient = {
        email: recipientSearch,
        name: recipientSearch.split('@')[0]
      };
      if (!selectedRecipients.find(r => r.email === newRecipient.email)) {
        setSelectedRecipients([...selectedRecipients, newRecipient]);
      }
      setRecipientSearch('');
    }
  };

  const handleRemoveRecipient = (email: string) => {
    setSelectedRecipients(selectedRecipients.filter(r => r.email !== email));
  };

  const handleSendEmail = () => {
    if (selectedRecipients.length === 0) {
      toast.error('Please add at least one recipient');
      return;
    }
    toast.success('Email will be sent when integration is complete!');
    handleCloseEmailModal();
  };

  const handleMail = () => {
    handleOpenEmailModal();
  };

  const handlePrint = () => {
    window.print();
    setShowActionsMenu(false);
  };

  const handleDownload = () => {
    if (!data) return;
    setShowActionsMenu(false);

    // Use browser's print dialog which allows saving as PDF
    // This gives pixel-perfect output identical to what user sees
    toast.info('Select "Save as PDF" as the destination in the print dialog', { duration: 5000 });
    window.print();
  };

  const handleAllStudents = () => {
    router.push(`/school/academics/assessments/${assessmentId}/reports/students`);
    setShowActionsMenu(false);
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-600"></div>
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
      {/* Print Styles */}
      <style jsx global>{`
        @media print {
          /* Hide everything except the report */
          body * {
            visibility: hidden;
          }

          /* Show only the printable report */
          #printable-report,
          #printable-report * {
            visibility: visible;
          }

          /* Position the report at the top left */
          #printable-report {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            box-shadow: none !important;
          }

          /* Remove margins and padding from body */
          body {
            margin: 0 !important;
            padding: 0 !important;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* A4 page setup */
          @page {
            size: A4 portrait;
            margin: 10mm;
          }

          /* Ensure backgrounds print */
          * {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          /* Hide action buttons and menus */
          .no-print {
            display: none !important;
          }

          /* Scale content to fit page */
          #printable-report {
            transform-origin: top left;
          }

          /* Ensure tables don't break across pages */
          table {
            page-break-inside: avoid;
          }

          tr {
            page-break-inside: avoid;
            page-break-after: auto;
          }

          /* Avoid page breaks inside sections */
          .p-4 {
            page-break-inside: avoid;
          }
        }
      `}</style>

      {/* Slim A4 Portrait Container */}
      <div className="mx-auto w-full max-w-[753px] px-4 print:px-0 print:max-w-full">
        {/* Actions Header - Hidden on print */}
        <div className="flex items-center justify-between mb-3 no-print print:hidden">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4 text-gray-700" />
            <h1 className="text-sm font-semibold text-gray-700">Assessment Report</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleOpenSmsModal}
              className="flex items-center gap-2 px-3 py-1.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-50"
            >
              <MessageSquare className="w-3 h-3" />
              SMS
            </button>
            <div className="relative">
              <button
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                className="flex items-center gap-1 px-3 py-1.5 text-xs bg-white border border-gray-300 rounded hover:bg-gray-50"
              >
                Actions
                <ChevronDown className="w-3 h-3" />
              </button>

              {showActionsMenu && (
                <div className="absolute right-0 mt-1 w-40 bg-white border border-gray-200 rounded shadow-lg z-10">
                  <div className="py-1">
                    <button
                      onClick={handleMail}
                      className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 text-left text-xs text-gray-700"
                    >
                      <Mail className="w-3 h-3" />
                      Mail
                    </button>
                    <button
                      onClick={handlePrint}
                      className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 text-left text-xs text-gray-700"
                    >
                      <Printer className="w-3 h-3" />
                      Print
                    </button>
                    <button
                      onClick={handleDownload}
                      className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 text-left text-xs text-gray-700"
                    >
                      <Download className="w-3 h-3" />
                      Download PDF
                    </button>
                    <button
                      onClick={handleAllStudents}
                      className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 text-left text-xs text-gray-700"
                    >
                      <Menu className="w-3 h-3" />
                      All Students
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Report Card - A4 Portrait styled */}
        <div id="printable-report" className="bg-white border border-gray-300 print:border-0">
          {/* Report Header */}
          <div className="p-4 border-b border-gray-300">
            <div className="flex items-start justify-between">
              {/* Left - School Info */}
              <div className="flex items-start gap-3">
                {data.branch.logo_url ? (
                  <img
                    src={data.branch.logo_url}
                    alt={data.branch.name}
                    className="w-20 h-20 object-contain"
                  />
                ) : (
                  <div className="w-20 h-20 bg-gray-100 border border-gray-300 flex items-center justify-center">
                    <School className="w-10 h-10 text-gray-400" />
                  </div>
                )}
                <div>
                  <h2 className="text-sm font-extrabold text-gray-900 uppercase">
                    {data.branch.name}
                  </h2>
                  <p className="text-[10px] text-gray-600 mt-0.5">
                    {data.branch.address}
                  </p>
                  <p className="text-[10px] text-gray-600">
                    Tel: {data.branch.phone}
                  </p>
                </div>
              </div>

              {/* Right - Report Title */}
              <div className="text-right">
                <h1 className="text-base font-extrabold text-gray-900 uppercase">
                  Assessment Report
                </h1>
                <p className="text-xs text-gray-700 mt-0.5 font-medium">
                  {data.assessment.academic_year_name} {data.assessment.level_name} {data.assessment.term_name} {data.assessment.is_combined ? 'Combined' : data.assessment.assessment_type_name}
                </p>
              </div>
            </div>
          </div>

          {/* Student Details */}
          <div className="p-4 border-b border-gray-300 bg-gray-50">
            <div className="flex items-start gap-4">
              {/* Photo - Circular container */}
              {data.student.profile_picture ? (
                <img
                  src={data.student.profile_picture}
                  alt={data.student.full_name}
                  className="w-20 h-20 object-cover rounded-full border-2 border-gray-300"
                />
              ) : (
                <div className="w-20 h-20 bg-gray-200 rounded-full border-2 border-gray-300 flex items-center justify-center">
                  <span className="text-xl font-bold text-gray-400">
                    {data.student.first_name.charAt(0)}{data.student.last_name.charAt(0)}
                  </span>
                </div>
              )}

              {/* Student Info Grid - 3 columns */}
              <div className="flex-1 grid grid-cols-3 gap-4">
                {/* Column 1: Name & Classroom */}
                <div className="space-y-2">
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase font-semibold">Name</p>
                    <p className="text-xs font-bold text-gray-900">{data.student.full_name}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase font-semibold">Class</p>
                    <p className="text-xs font-bold text-gray-900">{data.student.classroom_name}</p>
                  </div>
                </div>

                {/* Column 2: Adm. No. & Fee Balance */}
                <div className="space-y-2">
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase font-semibold">Adm. No.</p>
                    <p className="text-xs font-bold text-gray-900">{data.student.admission_number}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase font-semibold">Fee Balance</p>
                    <p className="text-xs font-bold text-gray-900">{data.branch.currency} {data.student.fee_balance.toLocaleString()}</p>
                  </div>
                </div>

                {/* Column 3: Attendance & Discipline */}
                <div className="space-y-2">
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase font-semibold">Attendance</p>
                    <p className="text-xs font-bold text-gray-900">-</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-gray-500 uppercase font-semibold">Discipline</p>
                    <p className="text-xs font-bold text-gray-900">-</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Assessment Performance */}
          {data.current_performance && (
            <div className="p-4 border-b border-gray-300">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="px-2 py-1.5 text-left font-bold text-gray-700 border border-gray-300">
                      Assessment Performance
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold text-gray-700 border border-gray-300">
                      <div>Total</div>
                      <div className="font-normal text-[9px] text-gray-500">Score</div>
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold text-gray-700 border border-gray-300">
                      <div>Mean</div>
                      <div className="font-normal text-[9px] text-gray-500">Score</div>
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold text-gray-700 border border-gray-300">
                      <div>Mean</div>
                      <div className="font-normal text-[9px] text-gray-500">Points</div>
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold text-gray-700 border border-gray-300">
                      <div>Mean</div>
                      <div className="font-normal text-[9px] text-gray-500">Grade</div>
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold text-gray-700 border border-gray-300">
                      <div>Class</div>
                      <div className="font-normal text-[9px] text-gray-500">Pos.</div>
                    </th>
                    <th className="px-2 py-1.5 text-center font-bold text-gray-700 border border-gray-300">
                      <div>Overall</div>
                      <div className="font-normal text-[9px] text-gray-500">Pos.</div>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {/* Current Assessment */}
                  <tr>
                    <td className="px-2 py-1.5 text-gray-900 border border-gray-300">
                      <span className="font-semibold">Current:</span>{' '}
                      <span className="text-gray-700">{data.current_performance.assessment_name}</span>
                    </td>
                    <td className="px-2 py-1.5 text-center text-gray-900 border border-gray-300">{data.current_performance.total_score}</td>
                    <td className="px-2 py-1.5 text-center text-gray-900 border border-gray-300">{data.current_performance.mean_score}</td>
                    <td className="px-2 py-1.5 text-center text-gray-900 border border-gray-300">{data.current_performance.mean_points}</td>
                    <td className={`px-2 py-1.5 text-center font-extrabold border border-gray-300 ${
                      ['X', 'Y', 'XY'].includes(data.current_performance.mean_grade) ? 'text-gray-500' : 'text-gray-900'
                    }`}>{data.current_performance.mean_grade}</td>
                    <td className="px-2 py-1.5 text-center text-gray-900 border border-gray-300">{data.current_performance.class_position}</td>
                    <td className="px-2 py-1.5 text-center text-gray-900 border border-gray-300">{data.current_performance.overall_position}</td>
                  </tr>

                  {/* Previous Assessment - Conditionally shown */}
                  {!data.assessment.hide_previous_assessment && (
                    <>
                      <tr>
                        <td className="px-2 py-1.5 text-gray-900 border border-gray-300">
                          <span className="font-semibold">Previous:</span>{' '}
                          <span className="text-gray-700">{data.previous_performance?.assessment_name || ''}</span>
                        </td>
                        <td className="px-2 py-1.5 text-center text-gray-900 border border-gray-300">
                          {data.previous_performance ? data.previous_performance.total_score : '-'}
                        </td>
                        <td className="px-2 py-1.5 text-center text-gray-900 border border-gray-300">
                          {data.previous_performance ? data.previous_performance.mean_score : '-'}
                        </td>
                        <td className="px-2 py-1.5 text-center text-gray-900 border border-gray-300">
                          {data.previous_performance ? data.previous_performance.mean_points : '-'}
                        </td>
                        <td className="px-2 py-1.5 text-center font-extrabold text-gray-900 border border-gray-300">
                          {data.previous_performance ? data.previous_performance.mean_grade : '-'}
                        </td>
                        <td className="px-2 py-1.5 text-center text-gray-900 border border-gray-300">
                          {data.previous_performance ? data.previous_performance.class_position : '-'}
                        </td>
                        <td className="px-2 py-1.5 text-center text-gray-900 border border-gray-300">
                          {data.previous_performance ? data.previous_performance.overall_position : '-'}
                        </td>
                      </tr>

                      {/* Value Addition */}
                      <tr className="bg-gray-50">
                        <td className="px-2 py-1.5 font-semibold text-gray-700 border border-gray-300">Value Addition</td>
                        <td className="px-2 py-1.5 text-center font-bold border border-gray-300">
                          {data.previous_performance ? (
                            <span className={data.current_performance.total_score - data.previous_performance.total_score >= 0 ? 'text-green-600' : 'text-red-600'}>
                              {data.current_performance.total_score - data.previous_performance.total_score > 0 ? '+' : ''}
                              {data.current_performance.total_score - data.previous_performance.total_score}
                            </span>
                          ) : '-'}
                        </td>
                        <td className="px-2 py-1.5 text-center font-bold border border-gray-300">
                          {data.previous_performance ? (
                            <span className={data.current_performance.mean_score - data.previous_performance.mean_score >= 0 ? 'text-green-600' : 'text-red-600'}>
                              {data.current_performance.mean_score - data.previous_performance.mean_score > 0 ? '+' : ''}
                              {data.current_performance.mean_score - data.previous_performance.mean_score}
                            </span>
                          ) : '-'}
                        </td>
                        <td className="px-2 py-1.5 text-center font-bold border border-gray-300">
                          {data.previous_performance ? (
                            <span className={data.current_performance.mean_points - data.previous_performance.mean_points >= 0 ? 'text-green-600' : 'text-red-600'}>
                              {data.current_performance.mean_points - data.previous_performance.mean_points > 0 ? '+' : ''}
                              {(data.current_performance.mean_points - data.previous_performance.mean_points).toFixed(1)}
                            </span>
                          ) : '-'}
                        </td>
                        <td className="px-2 py-1.5 text-center text-gray-400 border border-gray-300">-</td>
                        <td className="px-2 py-1.5 text-center text-gray-400 border border-gray-300">-</td>
                        <td className="px-2 py-1.5 text-center text-gray-400 border border-gray-300">-</td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Subject Results */}
          {data.subject_results && data.subject_results.length > 0 && (
            <div className="p-4 border-b border-gray-300">
              <table className="w-full text-[11px]">
                <thead>
                  <tr className="bg-gray-100">
                    <th className="px-1.5 py-1.5 text-left font-bold text-gray-700 border border-gray-300">Code</th>
                    <th className="px-1.5 py-1.5 text-left font-bold text-gray-700 border border-gray-300">Subject</th>
                    {!data.assessment.hide_paper_results && (
                      <th className="px-1.5 py-1.5 text-left font-bold text-gray-700 border border-gray-300">Results</th>
                    )}
                    <th className="px-1.5 py-1.5 text-center font-bold text-gray-700 border border-gray-300">Score</th>
                    <th className="px-1.5 py-1.5 text-center font-bold text-gray-700 border border-gray-300">Grade</th>
                    <th className="px-1.5 py-1.5 text-center font-bold text-gray-700 border border-gray-300">Pts</th>
                    <th className="px-1.5 py-1.5 text-center font-bold text-gray-700 border border-gray-300">Pos.</th>
                    <th className="px-1.5 py-1.5 text-left font-bold text-gray-700 border border-gray-300">Remarks</th>
                    <th className="px-1.5 py-1.5 text-center font-bold text-gray-700 border border-gray-300">Teacher</th>
                  </tr>
                </thead>
                <tbody>
                  {data.subject_results.map((subject, index) => (
                    <tr key={index}>
                      <td className="px-1.5 py-1.5 font-semibold text-gray-900 border border-gray-300">
                        {subject.subject_code}
                      </td>
                      <td className="px-1.5 py-1.5 text-gray-900 border border-gray-300">
                        {subject.subject_name}
                      </td>
                      {!data.assessment.hide_paper_results && (
                        <td className="px-1.5 py-1.5 text-gray-700 border border-gray-300">
                          {/* Papers displayed horizontally: pp1 pp2 with scores below */}
                          <div className="flex gap-2">
                            {subject.papers.map((p, i) => (
                              <div key={i} className="text-center">
                                <div className="text-[9px] text-gray-500 uppercase">{p.paper_code}</div>
                                <div className="font-medium">{p.score}/{p.max_score}</div>
                              </div>
                            ))}
                          </div>
                        </td>
                      )}
                      <td className="px-1.5 py-1.5 text-center font-extrabold text-gray-900 border border-gray-300">
                        {subject.total_score}
                      </td>
                      <td className="px-1.5 py-1.5 text-center font-extrabold text-gray-900 border border-gray-300">
                        {subject.grade}
                        {subject.is_retake && <sup className="text-blue-600 ml-0.5">R</sup>}
                      </td>
                      <td className="px-1.5 py-1.5 text-center font-semibold text-gray-900 border border-gray-300">
                        {subject.points}
                      </td>
                      <td className="px-1.5 py-1.5 text-center text-gray-700 border border-gray-300">
                        {subject.position}
                      </td>
                      <td className="px-1.5 py-1.5 text-gray-700 border border-gray-300">
                        {subject.remarks}
                      </td>
                      <td className="px-1.5 py-1.5 text-center text-gray-700 border border-gray-300">
                        {subject.teacher_initials}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Results Overview - Horizontal layout */}
          {data.results_overview && data.results_overview.length > 0 && (
            <div className="p-4 border-b border-gray-300">
              <p className="text-[11px] font-bold text-gray-700 uppercase mb-2">Results Overview</p>
              <div className="overflow-x-auto">
                <table className="text-[11px]">
                  <thead>
                    <tr>
                      <th className="px-2 py-1 text-left font-bold text-gray-700 border border-gray-300 bg-gray-100"></th>
                      {data.results_overview.map((item, index) => (
                        <th key={index} className="px-2 py-1 text-center font-bold text-gray-700 border border-gray-300 bg-gray-100 min-w-[50px]">
                          <div>{item.level_abbr}</div>
                          <div className="font-normal text-[9px] text-gray-500">{item.assessment_abbr}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {/* TOT Row */}
                    <tr>
                      <td className="px-2 py-1 font-bold text-gray-700 border border-gray-300 bg-gray-50">TOT</td>
                      {data.results_overview.map((item, index) => (
                        <td key={index} className="px-2 py-1 text-center text-gray-900 border border-gray-300">
                          {item.total}
                        </td>
                      ))}
                    </tr>
                    {/* MG Row */}
                    <tr>
                      <td className="px-2 py-1 font-bold text-gray-700 border border-gray-300 bg-gray-50">MG</td>
                      {data.results_overview.map((item, index) => (
                        <td key={index} className="px-2 py-1 text-center font-extrabold text-gray-900 border border-gray-300">
                          {item.mean_grade}
                        </td>
                      ))}
                    </tr>
                    {/* POS Row */}
                    <tr>
                      <td className="px-2 py-1 font-bold text-gray-700 border border-gray-300 bg-gray-50">POS</td>
                      {data.results_overview.map((item, index) => (
                        <td key={index} className="px-2 py-1 text-center text-gray-700 border border-gray-300">
                          {item.position}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Remarks Section */}
          <div className="p-4">
            {/* Class Teacher Remarks */}
            <div className="grid grid-cols-12 gap-4 mb-4">
              <div className="col-span-9">
                <p className="text-[11px] font-bold text-gray-700 uppercase mb-1">Class Teacher's Remarks</p>
                <p className="text-[11px] text-gray-900 min-h-[20px] border-b border-gray-300 pb-1">
                  {data.class_teacher_remarks || ''}
                </p>
              </div>
              <div className="col-span-3">
                <p className="text-[11px] font-bold text-gray-700 uppercase mb-1">Signature</p>
                <div className="border-b border-gray-300 h-5"></div>
              </div>
            </div>

            {/* Principal Remarks */}
            <div className="grid grid-cols-12 gap-4 mb-4">
              <div className="col-span-9">
                <p className="text-[11px] font-bold text-gray-700 uppercase mb-1">Principal's Remarks</p>
                <p className="text-[11px] text-gray-900 min-h-[20px] border-b border-gray-300 pb-1">
                  {data.principal_remarks || ''}
                </p>
              </div>
              <div className="col-span-3">
                <p className="text-[11px] font-bold text-gray-700 uppercase mb-1">Signature</p>
                <div className="border-b border-gray-300 h-5"></div>
              </div>
            </div>

            {/* Parent/Guardian Remarks - Conditionally shown */}
            {!data.assessment.hide_parent_remarks && (
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-9">
                  <p className="text-[11px] font-bold text-gray-700 uppercase mb-1">Parent/Guardian Remarks</p>
                  <div className="border-b border-gray-300 h-5"></div>
                </div>
                <div className="col-span-3">
                  <p className="text-[11px] font-bold text-gray-700 uppercase mb-1">Signature</p>
                  <div className="border-b border-gray-300 h-5"></div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SMS Modal */}
      {showSmsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={handleCloseSmsModal}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-3 flex items-center justify-between bg-gray-100 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">Send SMS</h2>
              <button
                type="button"
                onClick={handleCloseSmsModal}
                className="p-1 hover:bg-gray-200 rounded transition-colors"
              >
                <X className="w-4 h-4 text-gray-600" />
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
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-transparent font-mono"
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
                  className="text-sm text-gray-700 hover:underline"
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
                className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors"
              >
                <Send className="w-4 h-4" />
                Send Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Email Modal */}
      {showEmailModal && data && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={handleCloseEmailModal}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-3 flex items-center justify-between bg-gray-100 border-b border-gray-200">
              <h2 className="text-base font-semibold text-gray-900">Send Email</h2>
              <button
                type="button"
                onClick={handleCloseEmailModal}
                className="p-1 hover:bg-gray-200 rounded transition-colors"
              >
                <X className="w-4 h-4 text-gray-600" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {/* Recipients */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Recipients
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  {selectedRecipients.map((recipient) => (
                    <span
                      key={recipient.email}
                      className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-700 text-sm rounded-full"
                    >
                      {recipient.email}
                      <button
                        onClick={() => handleRemoveRecipient(recipient.email)}
                        className="hover:bg-gray-200 rounded-full p-0.5"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input
                    type="email"
                    value={recipientSearch}
                    onChange={(e) => setRecipientSearch(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddRecipient();
                      }
                    }}
                    placeholder="Type email address and press Enter..."
                    className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-transparent"
                  />
                  <button
                    type="button"
                    onClick={handleAddRecipient}
                    className="px-3 py-2 text-sm bg-gray-100 border border-gray-300 rounded-md hover:bg-gray-200 transition-colors"
                  >
                    Add
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Type to search a contact or enter an email address
                </p>
              </div>

              {/* Subject */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Subject
                </label>
                <input
                  type="text"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-transparent"
                />
              </div>

              {/* Message */}
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Message <span className="text-gray-400 font-normal">(optional)</span>
                </label>
                <textarea
                  value={emailMessage}
                  onChange={(e) => setEmailMessage(e.target.value)}
                  rows={6}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-gray-400 focus:border-transparent"
                  placeholder="Add an optional message to accompany the assessment report..."
                />
              </div>

              {/* Note */}
              <div className="p-3 bg-gray-50 border border-gray-200 rounded-md">
                <p className="text-xs text-gray-600">
                  <strong>Note:</strong> The student's assessment report will be attached as a PDF to this email.
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-2">
              <button
                onClick={handleCloseEmailModal}
                className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSendEmail}
                className="flex items-center gap-2 px-4 py-2 text-sm text-white bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors"
              >
                <Mail className="w-4 h-4" />
                Send Email
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
