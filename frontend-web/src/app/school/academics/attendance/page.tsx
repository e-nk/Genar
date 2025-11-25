'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Calendar,
  Users,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Eye,
  ClipboardCheck,
  BarChart3,
  Download,
  X,
  FileSpreadsheet,
} from 'lucide-react';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import { toast } from 'sonner';

interface ClassroomAttendance {
  id: number;
  name: string;
  code: string;
  level_name: string | null;
  stream_name: string | null;
  class_teacher: string | null;
  student_count: number;
  attendance_status: 'marked' | 'not_marked';
  session_id: number | null;
  session_status: string | null;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  attendance_rate: number;
  marked_by: string | null;
  marked_at: string | null;
}

interface AttendanceData {
  date: string;
  summary: {
    total_classrooms: number;
    marked_classrooms: number;
    pending_classrooms: number;
    total_students: number;
    present_count: number;
    absent_count: number;
    late_count: number;
    excused_count: number;
    overall_rate: number;
  };
  classrooms: ClassroomAttendance[];
}

export default function AttendancePage() {
  const router = useRouter();
  const [data, setData] = useState<AttendanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [filter, setFilter] = useState<'all' | 'marked' | 'not_marked'>('all');
  const [creatingSession, setCreatingSession] = useState<number | null>(null);

  // Report Modal State
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportDateFrom, setReportDateFrom] = useState<string>(
    new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [reportDateTo, setReportDateTo] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [reportClassroom, setReportClassroom] = useState<string>('all');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    fetchData();
  }, [selectedDate]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const response = await api.get<AttendanceData>(
        `/api/school/attendance/classrooms?date=${selectedDate}`
      );
      setData(response);
    } catch (error) {
      toast.error('Failed to load attendance data');
    } finally {
      setLoading(false);
    }
  };

  const handleTakeAttendance = async (classroomId: number) => {
    try {
      setCreatingSession(classroomId);
      const response = await api.post<{ session: { id: number } }>(
        '/api/school/attendance/sessions/create',
        {
          classroom_id: classroomId,
          date: selectedDate,
        }
      );
      router.push(`/school/academics/attendance/sessions/${response.session.id}`);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to create session';
      toast.error(errorMessage);
      setCreatingSession(null);
    }
  };

  const handleViewSession = (sessionId: number) => {
    router.push(`/school/academics/attendance/sessions/${sessionId}`);
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    const current = new Date(selectedDate);
    if (direction === 'prev') {
      current.setDate(current.getDate() - 1);
    } else {
      current.setDate(current.getDate() + 1);
    }
    setSelectedDate(current.toISOString().split('T')[0]);
  };

  const isToday = selectedDate === new Date().toISOString().split('T')[0];

  const handleExportReport = async () => {
    try {
      setExporting(true);

      // Build query params
      const params = new URLSearchParams({
        date_from: reportDateFrom,
        date_to: reportDateTo,
      });
      if (reportClassroom !== 'all') {
        params.append('classroom', reportClassroom);
      }

      // Get auth token and tenant
      const authToken = localStorage.getItem('auth_token');
      const branchData = localStorage.getItem('active_branch');
      const branchId = branchData ? JSON.parse(branchData)?.id?.toString() : '';

      // Get tenant from hostname
      const hostname = window.location.hostname;
      let tenant = '';
      if (hostname.includes('.eskolhub.com') && !['eskolhub.com', 'www.eskolhub.com', 'api.eskolhub.com'].includes(hostname)) {
        tenant = hostname.split('.')[0];
      } else if (hostname.includes('.localhost') && hostname !== 'localhost') {
        tenant = hostname.split('.')[0];
      }

      // Build headers
      const headers: Record<string, string> = {};
      if (authToken) {
        headers['Authorization'] = `Token ${authToken}`;
      }
      if (tenant) {
        headers['X-Tenant'] = tenant;
      }
      if (branchId) {
        headers['X-Branch'] = branchId;
      }

      // Fetch the file as blob
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/school/attendance/export/?${params.toString()}`,
        {
          method: 'GET',
          credentials: 'include',
          headers,
        }
      );

      if (!response.ok) {
        throw new Error('Failed to export report');
      }

      // Create download link
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;

      // Generate filename
      const classroomName = reportClassroom === 'all'
        ? 'All_Classes'
        : data?.classrooms.find(c => c.id.toString() === reportClassroom)?.name || 'Classroom';
      link.download = `Attendance_Report_${classroomName}_${reportDateFrom}_to_${reportDateTo}.xlsx`;

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);

      toast.success('Report downloaded successfully');
      setShowReportModal(false);
    } catch (error) {
      toast.error('Failed to export report');
    } finally {
      setExporting(false);
    }
  };

  const filteredClassrooms = data?.classrooms.filter((classroom) => {
    if (filter === 'all') return true;
    return classroom.attendance_status === filter;
  }) || [];

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading attendance...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  if (!data) {
    return (
      <A4Container>
        <div className="text-center py-12">
          <p className="text-gray-600">Failed to load data</p>
        </div>
      </A4Container>
    );
  }

  const completionPercentage = data.summary.total_classrooms > 0
    ? (data.summary.marked_classrooms / data.summary.total_classrooms) * 100
    : 0;

  return (
    <A4Container>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Attendance</h1>
            <p className="text-sm text-gray-600 mt-0.5">
              Track and manage daily classroom attendance
            </p>
          </div>
          <button
            onClick={() => setShowReportModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-colors text-sm font-medium"
          >
            <BarChart3 className="w-4 h-4" />
            Reports
          </button>
        </div>

        {/* Date Navigator */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => navigateDate('prev')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>

            <div className="flex items-center gap-3">
              <div
                className="p-2 rounded-lg"
                style={{ backgroundColor: '#D0E76A' }}
              >
                <Calendar className="w-5 h-5 text-gray-800" />
              </div>
              <div className="text-center">
                <p className="text-lg font-semibold text-gray-900">
                  {new Date(selectedDate).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </p>
                {isToday && (
                  <span className="text-xs font-medium text-green-600">Today</span>
                )}
              </div>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="px-2 py-1 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
              />
            </div>

            <button
              onClick={() => navigateDate('next')}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronRight className="w-5 h-5 text-gray-600" />
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {/* Overall Rate */}
          <div
            className="col-span-2 md:col-span-1 rounded-lg border p-4"
            style={{ backgroundColor: '#D0E76A', borderColor: '#bcd654' }}
          >
            <div className="flex items-center justify-between mb-2">
              <div
                className="p-2 rounded-lg"
                style={{ backgroundColor: '#bcd654' }}
              >
                <TrendingUp className="w-5 h-5 text-gray-800" />
              </div>
              <span className="text-3xl font-bold text-gray-900">
                {data.summary.overall_rate}%
              </span>
            </div>
            <p className="text-sm font-medium text-gray-900">Attendance Rate</p>
            <p className="text-xs text-gray-700 mt-1">
              {data.summary.present_count + data.summary.late_count} of{' '}
              {data.summary.present_count +
                data.summary.absent_count +
                data.summary.late_count +
                data.summary.excused_count}{' '}
              students
            </p>
          </div>

          {/* Present */}
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="w-4 h-4 text-green-600" />
              </div>
              <span className="text-2xl font-bold text-gray-900">
                {data.summary.present_count}
              </span>
            </div>
            <p className="text-sm font-medium text-gray-600">Present</p>
          </div>

          {/* Absent */}
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <XCircle className="w-4 h-4 text-red-600" />
              </div>
              <span className="text-2xl font-bold text-gray-900">
                {data.summary.absent_count}
              </span>
            </div>
            <p className="text-sm font-medium text-gray-600">Absent</p>
          </div>

          {/* Late */}
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-yellow-100 rounded-lg">
                <Clock className="w-4 h-4 text-yellow-600" />
              </div>
              <span className="text-2xl font-bold text-gray-900">
                {data.summary.late_count}
              </span>
            </div>
            <p className="text-sm font-medium text-gray-600">Late</p>
          </div>

          {/* Excused */}
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="p-2 bg-blue-100 rounded-lg">
                <AlertCircle className="w-4 h-4 text-blue-600" />
              </div>
              <span className="text-2xl font-bold text-gray-900">
                {data.summary.excused_count}
              </span>
            </div>
            <p className="text-sm font-medium text-gray-600">Excused</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-sm font-semibold text-gray-900">
                Attendance Completion
              </h2>
              <p className="text-xs text-gray-600">
                {data.summary.marked_classrooms} of {data.summary.total_classrooms}{' '}
                classrooms marked
              </p>
            </div>
            <span className="text-lg font-bold text-gray-900">
              {Math.round(completionPercentage)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                completionPercentage === 100
                  ? 'bg-green-600'
                  : completionPercentage >= 50
                  ? 'bg-lime-500'
                  : 'bg-yellow-500'
              }`}
              style={{ width: `${completionPercentage}%` }}
            />
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              filter === 'all'
                ? 'text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
            style={filter === 'all' ? { backgroundColor: '#1E293B' } : {}}
          >
            All Classrooms ({data.summary.total_classrooms})
          </button>
          <button
            onClick={() => setFilter('not_marked')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              filter === 'not_marked'
                ? 'bg-yellow-500 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            Pending ({data.summary.pending_classrooms})
          </button>
          <button
            onClick={() => setFilter('marked')}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              filter === 'marked'
                ? 'bg-green-600 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            Completed ({data.summary.marked_classrooms})
          </button>
        </div>

        {/* Classrooms Grid */}
        {filteredClassrooms.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <Users className="w-8 h-8 text-gray-800" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              No Classrooms Found
            </h3>
            <p className="text-gray-600">
              {filter === 'not_marked'
                ? 'All classrooms have been marked for this date!'
                : filter === 'marked'
                ? 'No classrooms have been marked yet.'
                : 'No classrooms available.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredClassrooms.map((classroom) => (
              <div
                key={classroom.id}
                className={`bg-white rounded-lg border overflow-hidden transition-all hover:shadow-md ${
                  classroom.attendance_status === 'marked'
                    ? 'border-green-200'
                    : 'border-yellow-200'
                }`}
              >
                {/* Card Header */}
                <div
                  className="px-4 py-3 border-b"
                  style={{
                    backgroundColor:
                      classroom.attendance_status === 'marked'
                        ? '#dcfce7'
                        : '#fef3c7',
                    borderColor:
                      classroom.attendance_status === 'marked'
                        ? '#86efac'
                        : '#fcd34d',
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="p-1.5 rounded-lg"
                        style={{ backgroundColor: '#D0E76A' }}
                      >
                        <Users className="w-4 h-4 text-gray-800" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {classroom.name}
                        </h3>
                        <p className="text-xs text-gray-600">
                          {classroom.level_name}
                          {classroom.stream_name && ` - ${classroom.stream_name}`}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${
                        classroom.attendance_status === 'marked'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-yellow-100 text-yellow-700'
                      }`}
                    >
                      {classroom.attendance_status === 'marked'
                        ? 'Completed'
                        : 'Pending'}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm text-gray-600">Students</span>
                    <span className="font-semibold text-gray-900">
                      {classroom.student_count}
                    </span>
                  </div>

                  {classroom.attendance_status === 'marked' ? (
                    <>
                      {/* Attendance Stats */}
                      <div className="grid grid-cols-4 gap-2 mb-3">
                        <div className="text-center p-2 bg-green-50 rounded">
                          <p className="text-lg font-bold text-green-600">
                            {classroom.present_count}
                          </p>
                          <p className="text-xs text-gray-600">Present</p>
                        </div>
                        <div className="text-center p-2 bg-red-50 rounded">
                          <p className="text-lg font-bold text-red-600">
                            {classroom.absent_count}
                          </p>
                          <p className="text-xs text-gray-600">Absent</p>
                        </div>
                        <div className="text-center p-2 bg-yellow-50 rounded">
                          <p className="text-lg font-bold text-yellow-600">
                            {classroom.late_count}
                          </p>
                          <p className="text-xs text-gray-600">Late</p>
                        </div>
                        <div className="text-center p-2 bg-blue-50 rounded">
                          <p className="text-lg font-bold text-blue-600">
                            {classroom.excused_count}
                          </p>
                          <p className="text-xs text-gray-600">Excused</p>
                        </div>
                      </div>

                      {/* Attendance Rate Bar */}
                      <div className="mb-3">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-gray-600">Attendance Rate</span>
                          <span className="font-semibold text-gray-900">
                            {classroom.attendance_rate}%
                          </span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full ${
                              classroom.attendance_rate >= 90
                                ? 'bg-green-500'
                                : classroom.attendance_rate >= 75
                                ? 'bg-yellow-500'
                                : 'bg-red-500'
                            }`}
                            style={{ width: `${classroom.attendance_rate}%` }}
                          />
                        </div>
                      </div>

                      {classroom.marked_by && (
                        <p className="text-xs text-gray-500 mb-3">
                          Marked by {classroom.marked_by}
                        </p>
                      )}

                      <button
                        onClick={() => handleViewSession(classroom.session_id!)}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-colors text-sm font-medium"
                      >
                        <Eye className="w-4 h-4" />
                        View Details
                      </button>
                    </>
                  ) : (
                    <>
                      {classroom.class_teacher && (
                        <p className="text-xs text-gray-500 mb-3">
                          Class Teacher: {classroom.class_teacher}
                        </p>
                      )}

                      <button
                        onClick={() => handleTakeAttendance(classroom.id)}
                        disabled={creatingSession === classroom.id}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                        style={{ backgroundColor: '#1E293B' }}
                      >
                        {creatingSession === classroom.id ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Creating...
                          </>
                        ) : (
                          <>
                            <ClipboardCheck className="w-4 h-4" />
                            Take Attendance
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Report Export Modal */}
        {showReportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center">
            <div
              className="absolute inset-0 bg-black/50"
              onClick={() => setShowReportModal(false)}
            />
            <div className="relative bg-white rounded-xl shadow-xl max-w-md w-full mx-4 overflow-hidden">
              {/* Modal Header */}
              <div
                className="px-6 py-4 border-b border-gray-200 flex items-center justify-between"
                style={{ backgroundColor: '#D0E76A' }}
              >
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-white/30 rounded-lg">
                    <FileSpreadsheet className="w-5 h-5 text-gray-800" />
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900">
                      Export Attendance Report
                    </h2>
                    <p className="text-sm text-gray-700">
                      Download attendance data as Excel
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowReportModal(false)}
                  className="p-2 hover:bg-white/30 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-800" />
                </button>
              </div>

              {/* Modal Body */}
              <div className="p-6 space-y-5">
                {/* Date Range */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-3">
                    Date Range
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        From
                      </label>
                      <input
                        type="date"
                        value={reportDateFrom}
                        onChange={(e) => setReportDateFrom(e.target.value)}
                        max={reportDateTo}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-transparent text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">
                        To
                      </label>
                      <input
                        type="date"
                        value={reportDateTo}
                        onChange={(e) => setReportDateTo(e.target.value)}
                        min={reportDateFrom}
                        max={new Date().toISOString().split('T')[0]}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-transparent text-sm"
                      />
                    </div>
                  </div>
                </div>

                {/* Classroom Selection */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Classroom
                  </label>
                  <select
                    value={reportClassroom}
                    onChange={(e) => setReportClassroom(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500 focus:border-transparent text-sm"
                  >
                    <option value="all">All Classrooms</option>
                    {data?.classrooms.map((classroom) => (
                      <option key={classroom.id} value={classroom.id.toString()}>
                        {classroom.name}{' '}
                        {classroom.level_name && `- ${classroom.level_name}`}
                      </option>
                    ))}
                  </select>
                  <p className="text-xs text-gray-500 mt-1">
                    {reportClassroom === 'all'
                      ? 'Each classroom will be on a separate sheet'
                      : 'Export data for the selected classroom only'}
                  </p>
                </div>

                {/* Quick Date Presets */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Quick Select
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => {
                        const today = new Date();
                        const weekAgo = new Date(today);
                        weekAgo.setDate(today.getDate() - 7);
                        setReportDateFrom(weekAgo.toISOString().split('T')[0]);
                        setReportDateTo(today.toISOString().split('T')[0]);
                      }}
                      className="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Last 7 Days
                    </button>
                    <button
                      onClick={() => {
                        const today = new Date();
                        const monthAgo = new Date(today);
                        monthAgo.setDate(today.getDate() - 30);
                        setReportDateFrom(monthAgo.toISOString().split('T')[0]);
                        setReportDateTo(today.toISOString().split('T')[0]);
                      }}
                      className="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Last 30 Days
                    </button>
                    <button
                      onClick={() => {
                        const today = new Date();
                        const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
                        setReportDateFrom(firstDay.toISOString().split('T')[0]);
                        setReportDateTo(today.toISOString().split('T')[0]);
                      }}
                      className="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      This Month
                    </button>
                    <button
                      onClick={() => {
                        const today = new Date();
                        const firstDayLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
                        const lastDayLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
                        setReportDateFrom(firstDayLastMonth.toISOString().split('T')[0]);
                        setReportDateTo(lastDayLastMonth.toISOString().split('T')[0]);
                      }}
                      className="px-3 py-1.5 text-xs font-medium border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                      Last Month
                    </button>
                  </div>
                </div>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  onClick={() => setShowReportModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleExportReport}
                  disabled={exporting}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  {exporting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Exporting...
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4" />
                      Download Excel
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </A4Container>
  );
}
