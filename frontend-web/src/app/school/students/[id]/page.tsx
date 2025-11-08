'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft, Edit, User, DollarSign, Calendar, BookOpen,
  AlertTriangle, Users, Plus, Link as LinkIcon, Unlink,
  Phone, Mail, MapPin, Briefcase, FileText, Receipt, TrendingUp,
  CheckCircle, XCircle, Clock, Award, UserCircle, X
} from 'lucide-react';
import { api } from '@/lib/api';
import { financeService } from '@/lib/financeService';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface Student {
  id: number;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  gender: string;
  religion: string;
  date_of_birth: string;
  birth_certificate_number: string;
  country: string;
  admission_number: string;
  current_class: number | null;
  classroom_name: string | null;
  admission_date: string;
  mode_of_learning: string;
  unique_personal_id: string;
  status: string;
  health_concerns: string;
  note: string;
  profile_picture: string | null;
  account_balance: number;
  parents: any[];
}

interface EmployeeParent {
  id: number;
  employee_id: number;
  employee_number: string;
  full_name: string;
  email: string;
  phone: string;
  photo: string | null;
  relationship: string;
  is_primary_contact: boolean;
  can_pickup: boolean;
  type: 'employee';
}

interface Classroom {
  id: number;
  name: string;
  code: string;
  class_teacher: number | null;
  teacher_name: string | null;
  capacity: number;
  student_count: number;
}

interface Invoice {
  id: number;
  reference: string;
  total: string;
  amount_paid: string;
  balance: string;
  status: string;
  invoice_date: string;
  due_date: string;
  fee_structure_name: string;
}

interface Receipt {
  id: number;
  reference: string;
  amount_received: string;
  payment_method_name: string;
  payment_date: string;
  status: string;
}

interface AttendanceRecord {
  id: number;
  session: {
    id: number;
    date: string;
    classroom_name: string;
  };
  status: string;
  remarks: string;
}

interface AttendanceStats {
  total_days: number;
  present_days: number;
  late_days: number;
  absent_days: number;
  excused_days: number;
  attendance_rate: number;
}

interface ExamSummary {
  id: number;
  exam_id: number;
  exam_name: string;
  exam_date: string;
  average_percentage: number;
  average_grade: string;
  class_rank: number;
  total_students: number;
}

type TabType = 'overview' | 'finance' | 'attendance' | 'performance' | 'discipline' | 'parents';

export default function StudentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;

  const [student, setStudent] = useState<Student | null>(null);
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [employeeParents, setEmployeeParents] = useState<EmployeeParent[]>([]);
  const [linkedParents, setLinkedParents] = useState<any[]>([]);

  // Finance state
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [loadingFinance, setLoadingFinance] = useState(false);

  // Attendance state
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [attendanceStats, setAttendanceStats] = useState<AttendanceStats | null>(null);
  const [loadingAttendance, setLoadingAttendance] = useState(false);

  // Performance state
  const [examSummaries, setExamSummaries] = useState<ExamSummary[]>([]);
  const [loadingPerformance, setLoadingPerformance] = useState(false);

  useEffect(() => {
    fetchStudent();
  }, [studentId]);

  useEffect(() => {
    if (activeTab === 'finance' && !invoices.length && !receipts.length) {
      fetchFinanceData();
    } else if (activeTab === 'attendance' && !attendanceRecords.length) {
      fetchAttendanceData();
    } else if (activeTab === 'performance' && !examSummaries.length) {
      fetchPerformanceData();
    } else if (activeTab === 'parents' && !linkedParents.length) {
      fetchParents();
    }
  }, [activeTab]);

  const fetchStudent = async () => {
    try {
      const data = await api.get<{
        student: Student;
        employee_parents: EmployeeParent[];
      }>(`/api/school/students/${studentId}`);
      setStudent(data.student);
      setEmployeeParents(data.employee_parents || []);

      // Fetch classroom details if assigned
      if (data.student.current_class) {
        fetchClassroom(data.student.current_class);
      }
    } catch (error) {
      toast.error('Failed to load student');
    } finally {
      setLoading(false);
    }
  };

  const fetchClassroom = async (classroomId: number) => {
    try {
      // FIX: The API returns data directly, not nested under 'classroom'
      const data = await api.get<Classroom>(`/api/school/academics/classrooms/${classroomId}`);
      setClassroom(data);
    } catch (error) {
      console.error('Failed to load classroom details');
    }
  };

  const fetchFinanceData = async () => {
    setLoadingFinance(true);
    try {
      const [invoicesData, receiptsData] = await Promise.all([
        financeService.getInvoices({ student: Number(studentId) }),
        financeService.getReceipts({ student: Number(studentId) }),
      ]);
      setInvoices(invoicesData);
      setReceipts(receiptsData);
    } catch (error) {
      toast.error('Failed to load finance data');
    } finally {
      setLoadingFinance(false);
    }
  };

  const fetchAttendanceData = async () => {
    setLoadingAttendance(true);
    try {
      const data = await api.get<{
        student: any;
        statistics: AttendanceStats;
        records: AttendanceRecord[];
      }>(`/api/school/attendance/students/${studentId}/history`);
      setAttendanceStats(data.statistics);
      setAttendanceRecords(data.records);
    } catch (error) {
      toast.error('Failed to load attendance data');
    } finally {
      setLoadingAttendance(false);
    }
  };

  const fetchPerformanceData = async () => {
    setLoadingPerformance(true);
    try {
      const data = await api.get<{ summaries: ExamSummary[] }>(
        `/api/school/assessments/students/${studentId}/summaries`
      );
      setExamSummaries(data.summaries);
    } catch (error) {
      console.error('Failed to load performance data');
    } finally {
      setLoadingPerformance(false);
    }
  };

  const fetchParents = async () => {
    try {
      const data = await api.get<{ parents: any[] }>(
        `/api/school/parents/students/${studentId}/parents`
      );
      setLinkedParents(data.parents || []);
    } catch (error) {
      console.error('Failed to load parents');
    }
  };

  const handleUnlinkParent = async (linkId: number) => {
    if (!confirm('Are you sure you want to unlink this parent?')) return;

    try {
      await api.delete(`/api/school/parents/students/${studentId}/parents/${linkId}/unlink`);
      toast.success('Parent unlinked successfully');
      fetchParents();
    } catch (error: any) {
      toast.error(error.message || 'Failed to unlink parent');
    }
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      active: 'bg-green-100 text-green-700',
      inactive: 'bg-gray-100 text-gray-700',
      suspended: 'bg-red-100 text-red-700',
      graduated: 'bg-blue-100 text-blue-700',
      transferred: 'bg-yellow-100 text-yellow-700',
      unpaid: 'bg-red-100 text-red-700',
      uncleared: 'bg-yellow-100 text-yellow-700',
      paid: 'bg-green-100 text-green-700',
      present: 'bg-green-100 text-green-700',
      absent: 'bg-red-100 text-red-700',
      late: 'bg-yellow-100 text-yellow-700',
      excused: 'bg-blue-100 text-blue-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading student...</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Student not found</p>
        <Button onClick={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </div>
    );
  }

  const tabs = [
    { id: 'overview' as TabType, label: 'Overview', icon: User },
    { id: 'finance' as TabType, label: 'Finance', icon: DollarSign },
    { id: 'attendance' as TabType, label: 'Attendance', icon: Calendar },
    { id: 'performance' as TabType, label: 'Performance', icon: BookOpen },
    { id: 'discipline' as TabType, label: 'Discipline', icon: AlertTriangle },
    { id: 'parents' as TabType, label: 'Parents', icon: Users },
  ];

  return (
    <div className="space-y-6 max-w-[1600px]">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.push('/school/students')}
        size="sm"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back
      </Button>

      {/* Compact Header */}
      <div 
        className="rounded-lg border overflow-hidden"
        style={{ borderColor: '#bcd654' }}
      >
        {/* Header Section */}
        <div 
          className="p-5"
          style={{ backgroundColor: '#D0E76A' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-xl">
                {student.profile_picture ? (
                  <img
                    src={student.profile_picture}
                    alt={student.full_name}
                    className="w-full h-full object-cover rounded-full"
                  />
                ) : (
                  `${student.first_name[0]}${student.last_name[0]}`
                )}
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{student.full_name}</h1>
                <div className="flex items-center gap-3 mt-1">
                  <p className="text-sm text-gray-700">{student.admission_number}</p>
                  <span className={`px-2 py-0.5 rounded text-xs font-medium capitalize ${getStatusColor(student.status)}`}>
                    {student.status}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-xs text-gray-700">Account Balance</p>
                <p className={`text-lg font-bold ${
                  student.account_balance < 0 ? 'text-red-600' : 'text-green-600'
                }`}>
                  KES {Math.abs(student.account_balance).toLocaleString()}
                </p>
              </div>
              <Button
                onClick={() => router.push(`/school/students/${studentId}/edit`)}
                size="sm"
                className="bg-school-primary-purple hover:bg-school-primary-purple/90"
              >
                <Edit className="w-4 h-4 mr-2" />
                Edit
              </Button>
            </div>
          </div>
        </div>

        {/* Quick Info Grid */}
        <div className="bg-white p-5 border-t border-gray-200">
          <div className="grid grid-cols-5 gap-4 text-sm">
            <div>
              <p className="text-xs text-gray-600 mb-1">Gender</p>
              <p className="font-medium text-gray-900 capitalize">{student.gender}</p>
            </div>
            <div>
              <p className="text-xs text-gray-600 mb-1">Date of Birth</p>
              <p className="font-medium text-gray-900">
                {new Date(student.date_of_birth).toLocaleDateString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600 mb-1">Admission Date</p>
              <p className="font-medium text-gray-900">
                {new Date(student.admission_date).toLocaleDateString()}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-600 mb-1">Current Class</p>
              <p className="font-medium text-gray-900">{student.classroom_name || 'Not assigned'}</p>
            </div>
            <div>
              <p className="text-xs text-gray-600 mb-1">Mode</p>
              <p className="font-medium text-gray-900 capitalize">{student.mode_of_learning}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="border-b border-gray-200 flex">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition-colors ${
                  activeTab === tab.id
                    ? 'bg-school-primary-purple text-white'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="p-6">
          {activeTab === 'overview' && <OverviewTab student={student} classroom={classroom} />}
          {activeTab === 'finance' && (
            <FinanceTab
              studentId={studentId}
              invoices={invoices}
              receipts={receipts}
              loading={loadingFinance}
              balance={student.account_balance}
            />
          )}
          {activeTab === 'attendance' && (
            <AttendanceTab
              records={attendanceRecords}
              stats={attendanceStats}
              loading={loadingAttendance}
            />
          )}
          {activeTab === 'performance' && (
            <PerformanceTab
              studentId={studentId}
              summaries={examSummaries}
              loading={loadingPerformance}
            />
          )}
          {activeTab === 'discipline' && <DisciplineTab />}
          {activeTab === 'parents' && (
            <ParentsTab
              linkedParents={linkedParents}
              employeeParents={employeeParents}
              studentId={studentId}
              onUnlink={handleUnlinkParent}
              onRefresh={fetchParents}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// Overview Tab Component
function OverviewTab({ student, classroom }: { student: any; classroom: any }) {
  const router = useRouter();
  
  return (
    <div className="space-y-6">
      {/* Current Classroom Card */}
      {classroom && (
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
          <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
            <Users className="w-4 h-4" />
            Current Classroom
          </h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">{classroom.name}</p>
              <p className="text-sm text-gray-600">{classroom.code}</p>
              {classroom.teacher_name && (
                <p className="text-sm text-gray-600 mt-1">
                  Teacher: {classroom.teacher_name}
                </p>
              )}
            </div>
            <Button
              onClick={() => router.push(`/school/academics/classrooms/${classroom.id}`)}
              variant="outline"
              size="sm"
            >
              View Class
            </Button>
          </div>
        </div>
      )}

      {/* Personal Information Grid */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Personal Information</h3>
        <div className="grid grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-gray-600 mb-1">Religion</p>
            <p className="font-medium text-gray-900">{student.religion || '-'}</p>
          </div>
          <div>
            <p className="text-gray-600 mb-1">Birth Certificate</p>
            <p className="font-medium text-gray-900">{student.birth_certificate_number || '-'}</p>
          </div>
          <div>
            <p className="text-gray-600 mb-1">Country</p>
            <p className="font-medium text-gray-900">{student.country}</p>
          </div>
          <div>
            <p className="text-gray-600 mb-1">Unique Personal ID</p>
            <p className="font-medium text-gray-900">{student.unique_personal_id || '-'}</p>
          </div>
        </div>
      </div>

      {/* Health & Notes */}
      {(student.health_concerns || student.note) && (
        <div className="space-y-4">
          {student.health_concerns && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Health Concerns</h3>
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <p className="text-sm text-gray-800">{student.health_concerns}</p>
              </div>
            </div>
          )}
          
          {student.note && (
            <div>
              <h3 className="text-sm font-semibold text-gray-900 mb-2">Notes</h3>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <p className="text-sm text-gray-800">{student.note}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Finance Tab Component
function FinanceTab({
  studentId,
  invoices,
  receipts,
  loading,
  balance
}: {
  studentId: string;
  invoices: Invoice[];
  receipts: Receipt[];
  loading: boolean;
  balance: number;
}) {
  const router = useRouter();

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="w-8 h-8 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-600 text-sm">Loading finance data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Balance Summary */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600 mb-1">Current Balance</p>
          <p className={`text-2xl font-bold ${
            balance < 0 ? 'text-red-600' : 'text-green-600'
          }`}>
            KES {Math.abs(balance).toLocaleString()}
          </p>
          {balance < 0 && <p className="text-xs text-red-600 mt-1">Outstanding</p>}
        </div>
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600 mb-1">Total Invoices</p>
          <p className="text-2xl font-bold text-gray-900">{invoices.length}</p>
        </div>
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
          <p className="text-sm text-gray-600 mb-1">Total Receipts</p>
          <p className="text-2xl font-bold text-gray-900">{receipts.length}</p>
        </div>
      </div>

      {/* Invoices */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Invoices ({invoices.length})
          </h3>
          <Button
            onClick={() => router.push('/school/finance/invoices')}
            variant="outline"
            size="sm"
          >
            View All
          </Button>
        </div>
        {invoices.length === 0 ? (
          <p className="text-center py-6 text-gray-500 text-sm">No invoices found</p>
        ) : (
          <div className="space-y-2">
            {invoices.slice(0, 5).map((invoice) => (
              <div
                key={invoice.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer"
                onClick={() => router.push(`/school/finance/invoices/${invoice.id}`)}
              >
                <div className="flex-1">
                  <p className="font-medium text-gray-900 text-sm">{invoice.reference}</p>
                  <p className="text-xs text-gray-600">{invoice.fee_structure_name}</p>
                </div>
                <div className="text-right mr-4">
                  <p className="text-sm font-bold text-gray-900">KES {parseFloat(invoice.balance).toLocaleString()}</p>
                  <p className="text-xs text-gray-600">{new Date(invoice.due_date).toLocaleDateString()}</p>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${getStatusColor(invoice.status)}`}>
                  {invoice.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Receipts */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
            <Receipt className="w-4 h-4" />
            Receipts ({receipts.length})
          </h3>
          <Button
            onClick={() => router.push('/school/finance/receipts')}
            variant="outline"
            size="sm"
          >
            View All
          </Button>
        </div>
        {receipts.length === 0 ? (
          <p className="text-center py-6 text-gray-500 text-sm">No receipts found</p>
        ) : (
          <div className="space-y-2">
            {receipts.slice(0, 5).map((receipt) => (
              <div
                key={receipt.id}
                className="flex items-center justify-between p-3 bg-gray-50 rounded-lg border border-gray-200"
              >
                <div className="flex-1">
                  <p className="font-medium text-gray-900 text-sm">{receipt.reference}</p>
                  <p className="text-xs text-gray-600">{receipt.payment_method_name}</p>
                </div>
                <div className="text-right mr-4">
                  <p className="text-sm font-bold text-green-600">KES {parseFloat(receipt.amount_received).toLocaleString()}</p>
                  <p className="text-xs text-gray-600">{new Date(receipt.payment_date).toLocaleDateString()}</p>
                </div>
                <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${getStatusColor(receipt.status)}`}>
                  {receipt.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Attendance Tab Component
function AttendanceTab({
  records,
  stats,
  loading
}: {
  records: AttendanceRecord[];
  stats: AttendanceStats | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="w-8 h-8 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-600 text-sm">Loading attendance data...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-12">
        <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-600">No attendance records found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-5 gap-4">
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
          <p className="text-xs text-gray-600 mb-1">Attendance Rate</p>
          <p className="text-2xl font-bold text-blue-600">{stats.attendance_rate}%</p>
        </div>
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
          <p className="text-xs text-gray-600 mb-1">Present</p>
          <p className="text-2xl font-bold text-green-600">{stats.present_days}</p>
        </div>
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
          <p className="text-xs text-gray-600 mb-1">Late</p>
          <p className="text-2xl font-bold text-yellow-600">{stats.late_days}</p>
        </div>
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
          <p className="text-xs text-gray-600 mb-1">Absent</p>
          <p className="text-2xl font-bold text-red-600">{stats.absent_days}</p>
        </div>
        <div className="bg-gray-50 rounded-lg border border-gray-200 p-4">
          <p className="text-xs text-gray-600 mb-1">Excused</p>
          <p className="text-2xl font-bold text-blue-600">{stats.excused_days}</p>
        </div>
      </div>

      {/* Recent Records */}
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Recent Attendance (Last 30 days)</h3>
        {records.length === 0 ? (
          <p className="text-center py-6 text-gray-500 text-sm">No records found</p>
        ) : (
          <div className="border border-gray-200 rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left px-4 py-3 font-semibold text-gray-900">Date</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-900">Status</th>
                  <th className="text-left px-4 py-3 font-semibold text-gray-900">Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {records.map((record) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-gray-900">
                      {new Date(record.session.date).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${getStatusColor(record.status)}`}>
                        {record.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{record.remarks || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// Performance Tab Component
function PerformanceTab({
  studentId,
  summaries,
  loading
}: {
  studentId: string;
  summaries: ExamSummary[];
  loading: boolean;
}) {
  const router = useRouter();

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="w-8 h-8 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-600 text-sm">Loading performance data...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">Exam Report Cards</h3>
        <Button
          onClick={() => router.push('/school/academics/assessments/reports')}
          variant="outline"
          size="sm"
        >
          View All Reports
        </Button>
      </div>

      {summaries.length === 0 ? (
        <div className="text-center py-12">
          <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600">No exam reports found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {summaries.map((summary) => (
            <div
              key={summary.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors cursor-pointer"
              onClick={() => router.push(`/school/academics/assessments/reports/student/${summary.id}`)}
            >
              <div className="flex-1">
                <p className="font-medium text-gray-900">{summary.exam_name}</p>
                <p className="text-xs text-gray-600">{new Date(summary.exam_date).toLocaleDateString()}</p>
              </div>
              <div className="flex items-center gap-6">
                <div className="text-center">
                  <p className="text-lg font-bold text-blue-600">{summary.average_percentage.toFixed(1)}%</p>
                  <p className="text-xs text-gray-600">Average</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-purple-600">{summary.average_grade}</p>
                  <p className="text-xs text-gray-600">Grade</p>
                </div>
                <div className="text-center">
                  <p className="text-lg font-bold text-gray-900">{summary.class_rank} / {summary.total_students}</p>
                  <p className="text-xs text-gray-600">Rank</p>
                </div>
              </div>
              <Button size="sm" variant="outline">
                <FileText className="w-4 h-4 mr-1" />
                View Report
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// Discipline Tab Component
function DisciplineTab() {
  return (
    <div className="text-center py-12">
      <AlertTriangle className="w-12 h-12 text-gray-300 mx-auto mb-4" />
      <h3 className="text-lg font-bold text-gray-900 mb-2">Discipline Records</h3>
      <p className="text-gray-600 mb-6">
        Student discipline records will be available once the Discipline module is implemented.
      </p>
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-md mx-auto">
        <p className="text-sm text-blue-800">
          <strong>Coming Soon:</strong> Record incidents, track behavior, assign consequences, and monitor student conduct.
        </p>
      </div>
    </div>
  );
}

// Parents Tab Component
function ParentsTab({
  linkedParents,
  employeeParents,
  studentId,
  onUnlink,
  onRefresh
}: {
  linkedParents: any[];
  employeeParents: EmployeeParent[];
  studentId: string;
  onUnlink: (linkId: number) => void;
  onRefresh: () => void;
}) {
  const router = useRouter();
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [parents, setParents] = useState<any[]>([]);
  const [loadingParents, setLoadingParents] = useState(false);

  const fetchAvailableParents = async () => {
    setLoadingParents(true);
    try {
      const data = await api.get<{ parents: any[] }>('/api/school/parents');
      setParents(data.parents);
    } catch (error) {
      toast.error('Failed to load parents');
    } finally {
      setLoadingParents(false);
    }
  };

  const handleLinkParent = async (parentId: number, relationship: string) => {
    try {
      await api.post(`/api/school/parents/students/${studentId}/parents/link`, {
        parent_id: parentId,
        relationship,
      });
      toast.success('Parent linked successfully');
      setShowLinkModal(false);
      onRefresh();
    } catch (error: any) {
      toast.error(error.message || 'Failed to link parent');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-900">
          Parents / Guardians ({linkedParents.length + employeeParents.length})
        </h3>
        <div className="flex gap-2">
          <Button
            onClick={() => router.push('/school/parents/create')}
            variant="outline"
            size="sm"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add New
          </Button>
          <Button
            onClick={() => {
              fetchAvailableParents();
              setShowLinkModal(true);
            }}
            variant="outline"
            size="sm"
          >
            <LinkIcon className="w-4 h-4 mr-2" />
            Link Existing
          </Button>
        </div>
      </div>

      {linkedParents.length === 0 && employeeParents.length === 0 ? (
        <div className="text-center py-12">
          <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-600">No parents linked</p>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Employee Parents */}
          {employeeParents.map((link) => (
            <div
              key={`emp-${link.id}`}
              className="flex items-center justify-between p-4 bg-purple-50 rounded-lg border border-purple-200"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-pink-600 flex items-center justify-center text-white font-semibold text-sm overflow-hidden">
                  {link.photo ? (
                    <img src={link.photo} alt={link.full_name} className="w-full h-full object-cover" />
                  ) : (
                    link.full_name.split(' ').map(n => n[0]).join('')
                  )}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{link.full_name}</p>
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <span className="capitalize">{link.relationship}</span>
                    {link.phone && (
                      <>
                        <span>•</span>
                        <span>{link.phone}</span>
                      </>
                    )}
                  </div>
                  <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded mt-1 inline-block">
                    Staff Member
                  </span>
                </div>
              </div>
            </div>
          ))}

          {/* Regular Parents */}
          {linkedParents.map((link) => (
            <div
              key={`parent-${link.id}`}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-white font-semibold text-sm">
                  {link.parent_name.split(' ').map((n: string) => n[0]).join('')}
                </div>
                <div>
                  <p className="font-medium text-gray-900">{link.parent_name}</p>
                  <div className="flex items-center gap-3 text-sm text-gray-600">
                    <span className="capitalize">{link.relationship}</span>
                    {link.parent_phone && (
                      <>
                        <span>•</span>
                        <span>{link.parent_phone}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="text-red-600 hover:text-red-700"
                onClick={() => onUnlink(link.id)}
              >
                <Unlink className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Link Parent Modal */}
      {showLinkModal && (
        <LinkParentModal
          parents={parents}
          loading={loadingParents}
          onLink={handleLinkParent}
          onClose={() => setShowLinkModal(false)}
        />
      )}
    </div>
  );
}

// Link Parent Modal Component
function LinkParentModal({
  parents,
  loading,
  onLink,
  onClose,
}: {
  parents: any[];
  loading: boolean;
  onLink: (parentId: number, relationship: string) => void;
  onClose: () => void;
}) {
  const [selectedParent, setSelectedParent] = useState('');
  const [relationship, setRelationship] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedParent && relationship) {
      onLink(parseInt(selectedParent), relationship);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/30 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6 bg-transparent">
          <h3 className="text-xl font-bold text-gray-900">Link Existing Parent</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="parent" className="text-sm font-medium text-gray-700 mb-1 block">
              Select Parent <span className="text-red-500">*</span>
            </Label>
            <select
              id="parent"
              value={selectedParent}
              onChange={(e) => setSelectedParent(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple text-sm"
              required
              disabled={loading}
            >
              <option value="">Choose parent...</option>
              {parents.map((parent) => (
                <option key={parent.id} value={parent.id}>
                  {parent.full_name} ({parent.phone_number})
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="relationship" className="text-sm font-medium text-gray-700 mb-1 block">
              Relationship <span className="text-red-500">*</span>
            </Label>
            <select
              id="relationship"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple text-sm"
              required
            >
              <option value="">Choose relationship...</option>
              <option value="father">Father</option>
              <option value="mother">Mother</option>
              <option value="guardian">Guardian</option>
              <option value="uncle">Uncle</option>
              <option value="aunt">Aunt</option>
              <option value="grandparent">Grandparent</option>
              <option value="sibling">Sibling</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="flex gap-3 justify-end pt-2">
            <Button type="button" variant="outline" onClick={onClose} size="sm">
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={loading}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              {loading ? 'Linking...' : 'Link Parent'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Helper function
function getStatusColor(status: string) {
  const colors: { [key: string]: string } = {
    active: 'bg-green-100 text-green-700',
    inactive: 'bg-gray-100 text-gray-700',
    suspended: 'bg-red-100 text-red-700',
    graduated: 'bg-blue-100 text-blue-700',
    transferred: 'bg-yellow-100 text-yellow-700',
    unpaid: 'bg-red-100 text-red-700',
    uncleared: 'bg-yellow-100 text-yellow-700',
    paid: 'bg-green-100 text-green-700',
    present: 'bg-green-100 text-green-700',
    absent: 'bg-red-100 text-red-700',
    late: 'bg-yellow-100 text-yellow-700',
    excused: 'bg-blue-100 text-blue-700',
  };
  return colors[status] || 'bg-gray-100 text-gray-700';
}