'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Calendar, Users, CheckCircle, XCircle, Clock, 
  AlertCircle, Plus, TrendingUp, Eye
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

interface AttendanceSession {
  id: number;
  classroom: number;
  classroom_name: string;
  date: string;
  status: string;
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  attendance_percentage: number;
  marked_by_name: string | null;
}

interface DashboardData {
  date: string;
  total_classrooms: number;
  marked_classrooms: number;
  pending_classrooms: number;
  total_students: number;
  present_count: number;
  absent_count: number;
  late_count: number;
  excused_count: number;
  attendance_rate: number;
  sessions: AttendanceSession[];
}

export default function AttendanceDashboardPage() {
  const router = useRouter();
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    try {
      const data = await api.get<DashboardData>('/api/school/attendance/dashboard');
      setDashboard(data);
    } catch (error) {
      toast.error('Failed to load attendance dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading attendance dashboard...</p>
        </div>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Failed to load dashboard</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Attendance</h1>
          <p className="text-gray-600">
            {new Date(dashboard.date).toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </p>
        </div>
        <Button
          onClick={() => router.push('/school/academics/attendance/take')}
          className="bg-school-primary-blue hover:bg-school-primary-violet"
        >
          <Plus className="w-5 h-5 mr-2" />
          Take Attendance
        </Button>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Overall Attendance Rate */}
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-white bg-opacity-20 rounded-lg">
              <TrendingUp className="w-6 h-6" />
            </div>
            <span className="text-3xl font-bold">{dashboard.attendance_rate}%</span>
          </div>
          <p className="text-sm text-blue-100 mb-1">Attendance Rate</p>
          <p className="text-xs text-blue-200">
            {dashboard.present_count + dashboard.late_count} of {dashboard.total_students} present
          </p>
        </div>

        {/* Present */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
            <span className="text-3xl font-bold text-gray-900">{dashboard.present_count}</span>
          </div>
          <p className="text-sm text-gray-600 mb-1">Present</p>
          <p className="text-xs text-gray-500">
            {dashboard.total_students > 0 
              ? Math.round((dashboard.present_count / dashboard.total_students) * 100)
              : 0}% of total
          </p>
        </div>

        {/* Absent */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-red-100 rounded-lg">
              <XCircle className="w-6 h-6 text-red-600" />
            </div>
            <span className="text-3xl font-bold text-gray-900">{dashboard.absent_count}</span>
          </div>
          <p className="text-sm text-gray-600 mb-1">Absent</p>
          <p className="text-xs text-gray-500">
            {dashboard.total_students > 0 
              ? Math.round((dashboard.absent_count / dashboard.total_students) * 100)
              : 0}% of total
          </p>
        </div>

        {/* Late */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
            <span className="text-3xl font-bold text-gray-900">{dashboard.late_count}</span>
          </div>
          <p className="text-sm text-gray-600 mb-1">Late</p>
          <p className="text-xs text-gray-500">
            {dashboard.total_students > 0 
              ? Math.round((dashboard.late_count / dashboard.total_students) * 100)
              : 0}% of total
          </p>
        </div>
      </div>

      {/* Progress Overview */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Today's Progress</h2>
          <span className="text-sm text-gray-600">
            {dashboard.marked_classrooms} of {dashboard.total_classrooms} classrooms marked
          </span>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">Completion</span>
            <span className="font-medium text-gray-900">
              {dashboard.total_classrooms > 0
                ? Math.round((dashboard.marked_classrooms / dashboard.total_classrooms) * 100)
                : 0}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-3">
            <div
              className="bg-blue-600 h-3 rounded-full transition-all"
              style={{
                width: `${dashboard.total_classrooms > 0
                  ? (dashboard.marked_classrooms / dashboard.total_classrooms) * 100
                  : 0}%`
              }}
            />
          </div>
        </div>

        {dashboard.pending_classrooms > 0 && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-yellow-900">
                {dashboard.pending_classrooms} classroom{dashboard.pending_classrooms !== 1 ? 's' : ''} pending
              </p>
              <p className="text-xs text-yellow-700 mt-1">
                Complete attendance marking for all classrooms
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Classroom Sessions */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Classroom Attendance</h2>
        </div>

        {dashboard.sessions.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <p className="mb-4">No attendance sessions for today</p>
            <Button
              onClick={() => router.push('/school/academics/attendance/take')}
              className="bg-school-primary-blue hover:bg-school-primary-violet"
            >
              <Plus className="w-5 h-5 mr-2" />
              Start Taking Attendance
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Classroom
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Total
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Present
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Absent
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Late
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Rate
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Status
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {dashboard.sessions.map((session) => (
                  <tr key={session.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <Users className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{session.classroom_name}</p>
                          {session.marked_by_name && (
                            <p className="text-xs text-gray-500">By {session.marked_by_name}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 font-medium">
                      {session.total_students}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-green-600">
                        {session.present_count}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-red-600">
                        {session.absent_count}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-yellow-600">
                        {session.late_count}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-16 bg-gray-200 rounded-full h-2">
                          <div
                            className={`h-2 rounded-full ${
                              session.attendance_percentage >= 90
                                ? 'bg-green-500'
                                : session.attendance_percentage >= 75
                                ? 'bg-yellow-500'
                                : 'bg-red-500'
                            }`}
                            style={{ width: `${session.attendance_percentage}%` }}
                          />
                        </div>
                        <span className="text-sm font-medium text-gray-900">
                          {session.attendance_percentage}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium capitalize ${
                          session.status === 'completed'
                            ? 'bg-green-100 text-green-700'
                            : session.status === 'in_progress'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {session.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button
                        onClick={() =>
                          router.push(`/school/academics/attendance/sessions/${session.id}`)
                        }
                        variant="outline"
                        size="sm"
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        View
                      </Button>
                    </td>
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