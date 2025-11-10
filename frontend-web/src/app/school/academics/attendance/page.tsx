'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Calendar, 
  Users, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertTriangle,
  Plus, 
  TrendingUp, 
  Eye,
  Award,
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
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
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

  const completionPercentage = dashboard.total_classrooms > 0
    ? (dashboard.marked_classrooms / dashboard.total_classrooms) * 100
    : 0;

  return (
    <div className="space-y-6 max-w-[1600px]">
      {/* Compact Header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Attendance Dashboard</h1>
          <p className="text-sm text-gray-600 mt-1">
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
          size="sm"
          className="bg-school-primary-purple hover:bg-school-primary-purple/90"
        >
          <Plus className="w-4 h-4 mr-2" />
          Take Attendance
        </Button>
      </div>

      {/* Compact Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        {/* Overall Rate - Highlighted */}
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
              {dashboard.attendance_rate}%
            </span>
          </div>
          <p className="text-sm font-medium text-gray-900">Attendance Rate</p>
          <p className="text-xs text-gray-700 mt-1">
            {dashboard.present_count + dashboard.late_count} of {dashboard.total_students}
          </p>
        </div>

        {/* Present */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-green-100 rounded-lg">
              <CheckCircle className="w-4 h-4 text-green-600" />
            </div>
            <span className="text-2xl font-bold text-gray-900">
              {dashboard.present_count}
            </span>
          </div>
          <p className="text-sm font-medium text-gray-600">Present</p>
          <p className="text-xs text-gray-500 mt-1">
            {dashboard.total_students > 0 
              ? Math.round((dashboard.present_count / dashboard.total_students) * 100)
              : 0}%
          </p>
        </div>

        {/* Absent */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-red-100 rounded-lg">
              <XCircle className="w-4 h-4 text-red-600" />
            </div>
            <span className="text-2xl font-bold text-gray-900">
              {dashboard.absent_count}
            </span>
          </div>
          <p className="text-sm font-medium text-gray-600">Absent</p>
          <p className="text-xs text-gray-500 mt-1">
            {dashboard.total_students > 0 
              ? Math.round((dashboard.absent_count / dashboard.total_students) * 100)
              : 0}%
          </p>
        </div>

        {/* Late */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Clock className="w-4 h-4 text-yellow-600" />
            </div>
            <span className="text-2xl font-bold text-gray-900">
              {dashboard.late_count}
            </span>
          </div>
          <p className="text-sm font-medium text-gray-600">Late</p>
          <p className="text-xs text-gray-500 mt-1">
            {dashboard.total_students > 0 
              ? Math.round((dashboard.late_count / dashboard.total_students) * 100)
              : 0}%
          </p>
        </div>

        {/* Excused */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Award className="w-4 h-4 text-blue-600" />
            </div>
            <span className="text-2xl font-bold text-gray-900">
              {dashboard.excused_count}
            </span>
          </div>
          <p className="text-sm font-medium text-gray-600">Excused</p>
          <p className="text-xs text-gray-500 mt-1">
            {dashboard.total_students > 0 
              ? Math.round((dashboard.excused_count / dashboard.total_students) * 100)
              : 0}%
          </p>
        </div>
      </div>

      {/* Compact Progress Overview */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="text-base font-semibold text-gray-900">Today's Progress</h2>
            <p className="text-sm text-gray-600">
              {dashboard.marked_classrooms} of {dashboard.total_classrooms} classrooms marked
            </p>
          </div>
          <span className="text-2xl font-bold text-gray-900">
            {Math.round(completionPercentage)}%
          </span>
        </div>

        <div className="w-full bg-gray-200 rounded-full h-2.5 mb-3">
          <div
            className={`h-2.5 rounded-full transition-all ${
              completionPercentage === 100
                ? 'bg-green-600'
                : completionPercentage >= 50
                ? 'bg-school-primary-purple'
                : 'bg-yellow-500'
            }`}
            style={{ width: `${completionPercentage}%` }}
          />
        </div>

        {dashboard.pending_classrooms > 0 && (
          <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-yellow-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-yellow-900">
                {dashboard.pending_classrooms} classroom{dashboard.pending_classrooms !== 1 ? 's' : ''} pending
              </p>
              <p className="text-xs text-yellow-700 mt-0.5">
                Complete attendance marking for all classrooms
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Classroom Sessions Table - Compact */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div 
          className="px-4 py-3 border-b flex items-center justify-between"
          style={{ backgroundColor: '#D0E76A', borderColor: '#bcd654' }}
        >
          <h2 className="text-base font-semibold text-gray-900">Classroom Attendance</h2>
          <span className="text-xs font-medium text-gray-700 bg-white px-2 py-1 rounded">
            {dashboard.sessions.length} {dashboard.sessions.length === 1 ? 'Session' : 'Sessions'}
          </span>
        </div>

        {dashboard.sessions.length === 0 ? (
          <div className="text-center py-12 px-4">
            <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-sm text-gray-600 mb-4">No attendance sessions for today</p>
            <Button
              onClick={() => router.push('/school/academics/attendance/take')}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Start Taking Attendance
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase">
                    Classroom
                  </th>
                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase">
                    Total
                  </th>
                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase">
                    Present
                  </th>
                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase">
                    Absent
                  </th>
                  <th className="px-4 py-2.5 text-center text-xs font-semibold text-gray-700 uppercase">
                    Late
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase">
                    Rate
                  </th>
                  <th className="px-4 py-2.5 text-left text-xs font-semibold text-gray-700 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-700 uppercase">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {dashboard.sessions.map((session) => (
                  <tr key={session.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div 
                          className="p-1.5 rounded-lg"
                          style={{ backgroundColor: '#D0E76A' }}
                        >
                          <Users className="w-4 h-4 text-gray-800" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {session.classroom_name}
                          </p>
                          {session.marked_by_name && (
                            <p className="text-xs text-gray-500">
                              By {session.marked_by_name}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-sm font-semibold text-gray-900">
                        {session.total_students}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-sm font-semibold text-green-600">
                        {session.present_count}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-sm font-semibold text-red-600">
                        {session.absent_count}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span className="text-sm font-semibold text-yellow-600">
                        {session.late_count}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-1.5 min-w-[60px]">
                          <div
                            className={`h-1.5 rounded-full transition-all ${
                              session.attendance_percentage >= 90
                                ? 'bg-green-500'
                                : session.attendance_percentage >= 75
                                ? 'bg-yellow-500'
                                : 'bg-red-500'
                            }`}
                            style={{ width: `${session.attendance_percentage}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-gray-900 min-w-[35px]">
                          {session.attendance_percentage}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                        session.status === 'completed'
                          ? 'bg-green-100 text-green-700'
                          : session.status === 'in_progress'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {session.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => router.push(`/school/academics/attendance/sessions/${session.id}`)}
                        className="p-1.5 text-school-primary-purple hover:bg-purple-50 rounded-lg transition-colors"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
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