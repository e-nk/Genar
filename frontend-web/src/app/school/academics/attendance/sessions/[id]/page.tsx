'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  X,
  Clock,
  AlertCircle,
  Users,
  Search,
  Save,
  CheckCircle,
  XCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import { toast } from 'sonner';

interface AttendanceRecord {
  id: number;
  student: number;
  student_name: string;
  admission_number: string;
  status: string;
  remarks: string;
}

interface Session {
  id: number;
  classroom_name: string;
  date: string;
  status: string;
  marked_by_name: string | null;
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  attendance_percentage: number;
  records: AttendanceRecord[];
}

type AttendanceStatus = 'present' | 'absent' | 'late' | 'excused';

export default function AttendanceSessionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.id as string;

  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editedRecords, setEditedRecords] = useState<
    Record<number, { status: AttendanceStatus; remarks: string }>
  >({});

  useEffect(() => {
    fetchSession();
  }, [sessionId]);

  const fetchSession = async () => {
    try {
      const data = await api.get<Session>(
        `/api/school/attendance/sessions/${sessionId}`
      );
      setSession(data);
      // Initialize edited records with current values
      const initialEdits: Record<number, { status: AttendanceStatus; remarks: string }> = {};
      data.records.forEach((record) => {
        initialEdits[record.student] = {
          status: record.status as AttendanceStatus,
          remarks: record.remarks,
        };
      });
      setEditedRecords(initialEdits);
    } catch (error) {
      toast.error('Failed to load attendance session');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (studentId: number, newStatus: AttendanceStatus) => {
    setEditedRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        status: newStatus,
      },
    }));
  };

  const handleRemarksChange = (studentId: number, remarks: string) => {
    setEditedRecords((prev) => ({
      ...prev,
      [studentId]: {
        ...prev[studentId],
        remarks,
      },
    }));
  };

  const handleSave = async () => {
    if (!session) return;

    try {
      setSaving(true);
      const records = Object.entries(editedRecords).map(([studentId, data]) => ({
        student_id: parseInt(studentId),
        status: data.status,
        remarks: data.remarks,
      }));

      await api.post(`/api/school/attendance/sessions/${sessionId}/mark`, {
        records,
      });

      toast.success('Attendance saved successfully');
      setEditMode(false);
      fetchSession();
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to save attendance';
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const markAllAs = (status: AttendanceStatus) => {
    if (!session) return;
    const newEdits: Record<number, { status: AttendanceStatus; remarks: string }> = {};
    session.records.forEach((record) => {
      newEdits[record.student] = {
        status,
        remarks: editedRecords[record.student]?.remarks || '',
      };
    });
    setEditedRecords(newEdits);
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading session...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  if (!session) {
    return (
      <A4Container>
        <div className="text-center py-12">
          <p className="text-gray-600">Session not found</p>
          <button
            onClick={() => router.back()}
            className="mt-4 px-4 py-2 rounded-lg text-white font-medium"
            style={{ backgroundColor: '#1E293B' }}
          >
            Go Back
          </button>
        </div>
      </A4Container>
    );
  }

  const filteredRecords = session.records.filter((record) => {
    const currentStatus = editMode
      ? editedRecords[record.student]?.status || record.status
      : record.status;
    const matchesFilter = filter === 'all' || currentStatus === filter;
    const matchesSearch =
      searchQuery === '' ||
      record.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.admission_number.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  // Calculate current stats based on edited records
  const currentStats = editMode
    ? {
        present: Object.values(editedRecords).filter((r) => r.status === 'present').length,
        absent: Object.values(editedRecords).filter((r) => r.status === 'absent').length,
        late: Object.values(editedRecords).filter((r) => r.status === 'late').length,
        excused: Object.values(editedRecords).filter((r) => r.status === 'excused').length,
      }
    : {
        present: session.present_count,
        absent: session.absent_count,
        late: session.late_count,
        excused: session.excused_count,
      };

  const attendanceRate =
    session.total_students > 0
      ? Math.round(
          ((currentStats.present + currentStats.late) / session.total_students) * 100
        )
      : 0;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'present':
        return <Check className="w-4 h-4 text-green-600" />;
      case 'absent':
        return <X className="w-4 h-4 text-red-600" />;
      case 'late':
        return <Clock className="w-4 h-4 text-yellow-600" />;
      case 'excused':
        return <AlertCircle className="w-4 h-4 text-blue-600" />;
      default:
        return null;
    }
  };

  return (
    <A4Container>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <button
            onClick={() => router.push('/school/academics/attendance')}
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-3"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Attendance
          </button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {session.classroom_name}
              </h1>
              <p className="text-sm text-gray-600 mt-0.5">
                {new Date(session.date).toLocaleDateString('en-US', {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                })}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {editMode ? (
                <>
                  <button
                    onClick={() => {
                      setEditMode(false);
                      // Reset edited records
                      const initialEdits: Record<
                        number,
                        { status: AttendanceStatus; remarks: string }
                      > = {};
                      session.records.forEach((record) => {
                        initialEdits[record.student] = {
                          status: record.status as AttendanceStatus,
                          remarks: record.remarks,
                        };
                      });
                      setEditedRecords(initialEdits);
                    }}
                    className="px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-colors text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                    style={{ backgroundColor: '#1E293B' }}
                  >
                    {saving ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Saving...
                      </>
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                </>
              ) : (
                <button
                  onClick={() => setEditMode(true)}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  Edit Attendance
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Session Info Card */}
        <div
          className="rounded-lg border overflow-hidden"
          style={{ borderColor: '#bcd654' }}
        >
          <div className="p-4" style={{ backgroundColor: '#D0E76A' }}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className="p-2 rounded-lg"
                  style={{ backgroundColor: '#bcd654' }}
                >
                  <Users className="w-5 h-5 text-gray-800" />
                </div>
                <div>
                  <p className="font-semibold text-gray-900">
                    {session.total_students} Students
                  </p>
                  {session.marked_by_name && (
                    <p className="text-xs text-gray-700">
                      Marked by {session.marked_by_name}
                    </p>
                  )}
                </div>
              </div>
              <span
                className={`px-3 py-1 rounded text-xs font-semibold ${
                  session.status === 'completed'
                    ? 'bg-green-100 text-green-700'
                    : session.status === 'in_progress'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {session.status.replace('_', ' ')}
              </span>
            </div>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-5 bg-white border-t" style={{ borderColor: '#bcd654' }}>
            <div className="text-center p-3 border-r border-gray-200">
              <p className="text-xl font-bold text-gray-900">{session.total_students}</p>
              <p className="text-xs text-gray-600">Total</p>
            </div>
            <div className="text-center p-3 border-r border-gray-200">
              <p className="text-xl font-bold text-green-600">{currentStats.present}</p>
              <p className="text-xs text-gray-600">Present</p>
            </div>
            <div className="text-center p-3 border-r border-gray-200">
              <p className="text-xl font-bold text-red-600">{currentStats.absent}</p>
              <p className="text-xs text-gray-600">Absent</p>
            </div>
            <div className="text-center p-3 border-r border-gray-200">
              <p className="text-xl font-bold text-yellow-600">{currentStats.late}</p>
              <p className="text-xs text-gray-600">Late</p>
            </div>
            <div className="text-center p-3">
              <p className="text-xl font-bold text-blue-600">{currentStats.excused}</p>
              <p className="text-xs text-gray-600">Excused</p>
            </div>
          </div>
        </div>

        {/* Attendance Rate */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-semibold text-gray-700">
              Overall Attendance Rate
            </span>
            <span className="text-lg font-bold text-gray-900">{attendanceRate}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                attendanceRate >= 90
                  ? 'bg-green-500'
                  : attendanceRate >= 75
                  ? 'bg-yellow-500'
                  : 'bg-red-500'
              }`}
              style={{ width: `${attendanceRate}%` }}
            />
          </div>
        </div>

        {/* Quick Actions (Edit Mode Only) */}
        {editMode && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm font-medium text-blue-900 mb-3">Quick Actions</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => markAllAs('present')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-green-100 text-green-700 text-sm font-medium hover:bg-green-200 transition-colors"
              >
                <CheckCircle className="w-4 h-4" />
                Mark All Present
              </button>
              <button
                onClick={() => markAllAs('absent')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-100 text-red-700 text-sm font-medium hover:bg-red-200 transition-colors"
              >
                <XCircle className="w-4 h-4" />
                Mark All Absent
              </button>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filter === 'all'
                  ? 'text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
              style={filter === 'all' ? { backgroundColor: '#1E293B' } : {}}
            >
              All ({session.records.length})
            </button>
            <button
              onClick={() => setFilter('present')}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filter === 'present'
                  ? 'bg-green-600 text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Present ({currentStats.present})
            </button>
            <button
              onClick={() => setFilter('absent')}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filter === 'absent'
                  ? 'bg-red-600 text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Absent ({currentStats.absent})
            </button>
            <button
              onClick={() => setFilter('late')}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filter === 'late'
                  ? 'bg-yellow-600 text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Late ({currentStats.late})
            </button>
            <button
              onClick={() => setFilter('excused')}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                filter === 'excused'
                  ? 'bg-blue-600 text-white'
                  : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
              }`}
            >
              Excused ({currentStats.excused})
            </button>
          </div>

          {/* Search */}
          <div className="relative max-w-xs">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search students..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
            />
          </div>
        </div>

        {/* Records Table */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead style={{ backgroundColor: '#D0E76A' }}>
              <tr>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-900">
                  Student
                </th>
                <th className="text-left px-4 py-3 text-sm font-semibold text-gray-900">
                  Admission No.
                </th>
                <th className="text-center px-4 py-3 text-sm font-semibold text-gray-900">
                  Status
                </th>
                {editMode && (
                  <th className="text-left px-4 py-3 text-sm font-semibold text-gray-900">
                    Remarks
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={editMode ? 4 : 3} className="px-4 py-12 text-center text-gray-500">
                    No records found
                  </td>
                </tr>
              ) : (
                filteredRecords.map((record) => {
                  const currentStatus = editMode
                    ? editedRecords[record.student]?.status || record.status
                    : record.status;

                  return (
                    <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium text-gray-900">{record.student_name}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-gray-600">{record.admission_number}</p>
                      </td>
                      <td className="px-4 py-3">
                        {editMode ? (
                          <div className="flex items-center justify-center gap-1">
                            <button
                              onClick={() => handleStatusChange(record.student, 'present')}
                              className={`p-2 rounded-lg transition-colors ${
                                currentStatus === 'present'
                                  ? 'bg-green-100 text-green-700'
                                  : 'hover:bg-gray-100 text-gray-400'
                              }`}
                              title="Present"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleStatusChange(record.student, 'absent')}
                              className={`p-2 rounded-lg transition-colors ${
                                currentStatus === 'absent'
                                  ? 'bg-red-100 text-red-700'
                                  : 'hover:bg-gray-100 text-gray-400'
                              }`}
                              title="Absent"
                            >
                              <X className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleStatusChange(record.student, 'late')}
                              className={`p-2 rounded-lg transition-colors ${
                                currentStatus === 'late'
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'hover:bg-gray-100 text-gray-400'
                              }`}
                              title="Late"
                            >
                              <Clock className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => handleStatusChange(record.student, 'excused')}
                              className={`p-2 rounded-lg transition-colors ${
                                currentStatus === 'excused'
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'hover:bg-gray-100 text-gray-400'
                              }`}
                              title="Excused"
                            >
                              <AlertCircle className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-2">
                            {getStatusIcon(currentStatus)}
                            <span
                              className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold ${
                                currentStatus === 'present'
                                  ? 'bg-green-100 text-green-700'
                                  : currentStatus === 'absent'
                                  ? 'bg-red-100 text-red-700'
                                  : currentStatus === 'late'
                                  ? 'bg-yellow-100 text-yellow-700'
                                  : 'bg-blue-100 text-blue-700'
                              }`}
                            >
                              {currentStatus}
                            </span>
                          </div>
                        )}
                      </td>
                      {editMode && (
                        <td className="px-4 py-3">
                          <input
                            type="text"
                            value={editedRecords[record.student]?.remarks || ''}
                            onChange={(e) =>
                              handleRemarksChange(record.student, e.target.value)
                            }
                            placeholder="Add remarks..."
                            className="w-full px-2 py-1 text-sm border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-lime-500"
                          />
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </A4Container>
  );
}
