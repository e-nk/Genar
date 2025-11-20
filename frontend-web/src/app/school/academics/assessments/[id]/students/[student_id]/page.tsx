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
}

interface Branch {
  id: number;
  name: string;
  address: string;
  phone: string;
  email: string;
  logo_url: string | null;
}

interface StudentReportData {
  assessment: Assessment;
  student: Student;
  branch: Branch;
  // Will add more fields as we build the report card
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
      // TODO: Implement API endpoint
      // const response = await api.get<StudentReportData>(
      //   `/api/school/academics/assessments/${assessmentId}/students/${studentId}/report/`
      // );
      // setData(response);

      // Temporary mock data
      setData({
        assessment: {
          id: parseInt(assessmentId),
          academic_year_name: '2025',
          term_name: 'Term 3',
          level_name: 'Form 2',
          assessment_type_name: 'End Term',
          is_combined: true,
          show_ranking: true,
        },
        student: {
          id: parseInt(studentId),
          first_name: 'Kinan',
          last_name: 'Bashi Mohamed Basha',
          full_name: 'Kinan Bashi Mohamed Basha',
          admission_number: 'S2660',
        },
        branch: {
          id: 1,
          name: 'CALIFORNIA SECONDARY SCHOOL',
          address: 'P.O. Box 1234-00100, Nairobi, Kenya',
          phone: '+254 207 907 979',
          email: 'info@californiasecondary.ac.ke',
          logo_url: null,
        },
      });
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
        <div className="flex items-center justify-between mb-4 no-print">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-school-primary-navy" />
            <h1 className="text-xl font-semibold text-school-primary-navy">Assessment Report</h1>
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
          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-6 border-b-2 border-school-primary-navy">
            <div className="flex items-start justify-between">
              {/* Left side - School Info */}
              <div className="flex items-start gap-4">
                {/* School Logo */}
                <div className="flex-shrink-0">
                  {data.branch.logo_url ? (
                    <img
                      src={data.branch.logo_url}
                      alt={data.branch.name}
                      className="w-20 h-20 object-contain rounded-lg bg-white p-2 border border-gray-200"
                    />
                  ) : (
                    <div className="w-20 h-20 bg-white rounded-lg border-2 border-school-primary-navy flex items-center justify-center">
                      <School className="w-10 h-10 text-school-primary-navy" />
                    </div>
                  )}
                </div>

                {/* School Details */}
                <div>
                  <h2 className="text-xl font-bold text-school-primary-navy mb-1">
                    {data.branch.name}
                  </h2>
                  <p className="text-sm text-gray-700 mb-0.5">
                    {data.branch.address}
                  </p>
                  <p className="text-sm text-gray-700 mb-0.5">
                    {data.branch.phone}
                  </p>
                  <p className="text-sm text-gray-700">
                    {data.branch.email}
                  </p>
                </div>
              </div>

              {/* Right side - Report Title */}
              <div className="text-right">
                <h1 className="text-2xl font-bold text-school-primary-navy mb-2">
                  ASSESSMENT REPORT
                </h1>
                <p className="text-base font-semibold text-gray-700">
                  {data.assessment.academic_year_name} {data.assessment.level_name} {data.assessment.term_name}
                </p>
                <p className="text-sm text-gray-600">
                  {data.assessment.is_combined ? 'Combined Assessment' : data.assessment.assessment_type_name}
                </p>
              </div>
            </div>
          </div>

          {/* Student Details Section - Coming Next */}
          <div className="p-6">
            <div className="text-center py-8 text-gray-500">
              <p className="text-sm">Student details section will be added here</p>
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
