'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Check, X, Clock, AlertCircle, Calendar, Users, Search } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

export default function AttendanceSessionDetailPage() {
  const router = useRouter();
  const params = useParams();
  const sessionId = params.id as string;

  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchSession();
  }, [sessionId]);

  const fetchSession = async () => {
    try {
      const data = await api.get<Session>(`/api/school/attendance/sessions/${sessionId}`);
      setSession(data);
    } catch (error) {
      toast.error('Failed to load attendance session');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading session...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Session not found</p>
        <Button onClick={() => router.back()} className="mt-4 bg-school-primary-purple hover:bg-school-primary-purple/90">
          Go Back
        </Button>
      </div>
    );
  }

  const filteredRecords = session.records.filter(record => {
    const matchesFilter = filter === 'all' || record.status === filter;
    const matchesSearch = searchQuery === '' || 
      record.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.admission_number.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present': return 'bg-green-500';
      case 'absent': return 'bg-red-500';
      case 'late': return 'bg-yellow-500';
      case 'excused': return 'bg-blue-500';
      default: return 'bg-gray-300';
    }
  };

  return (
    <div className="space-y-6 max-w-[1600px]">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-3 hover:bg-gray-100"
          size="sm"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <h1 className="text-2xl font-bold text-gray-900">Attendance Session Details</h1>
        <p className="text-sm text-gray-600 mt-1">
          View detailed attendance records for this session
        </p>
      </div>

      {/* Session Info Card */}
      <div 
        className="rounded-lg border overflow-hidden"
        style={{ borderColor: '#bcd654' }}
      >
        <div 
          className="p-5"
          style={{ backgroundColor: '#D0E76A' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div 
                className="p-2 rounded-lg"
                style={{ backgroundColor: '#bcd654' }}
              >
                <Users className="w-6 h-6 text-gray-800" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">{session.classroom_name}</h2>
                <p className="text-sm text-gray-700">
                  {new Date(session.date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
            </div>
            <span className={`inline-flex items-center px-3 py-1 rounded text-xs font-semibold ${
              session.status === 'completed'
                ? 'bg-green-100 text-green-700'
                : session.status === 'in_progress'
                ? 'bg-blue-100 text-blue-700'
                : 'bg-gray-100 text-gray-700'
            }`}>
              {session.status.replace('_', ' ')}
            </span>
          </div>
        </div>

        {/* Stats Bar */}
        <div 
          className="grid grid-cols-5 bg-white border-t"
          style={{ borderColor: '#bcd654' }}
        >
          <div className="text-center p-4 border-r border-gray-200">
            <p className="text-2xl font-bold text-gray-900">{session.total_students}</p>
            <p className="text-xs text-gray-600 mt-1">Total</p>
          </div>
          <div className="text-center p-4 border-r border-gray-200">
            <p className="text-2xl font-bold text-green-600">{session.present_count}</p>
            <p className="text-xs text-gray-600 mt-1">Present</p>
          </div>
          <div className="text-center p-4 border-r border-gray-200">
            <p className="text-2xl font-bold text-red-600">{session.absent_count}</p>
            <p className="text-xs text-gray-600 mt-1">Absent</p>
          </div>
          <div className="text-center p-4 border-r border-gray-200">
            <p className="text-2xl font-bold text-yellow-600">{session.late_count}</p>
            <p className="text-xs text-gray-600 mt-1">Late</p>
          </div>
          <div className="text-center p-4">
            <p className="text-2xl font-bold text-blue-600">{session.excused_count}</p>
            <p className="text-xs text-gray-600 mt-1">Excused</p>
          </div>
        </div>
      </div>

      {/* Attendance Rate */}
      <div className="bg-white rounded-lg border border-gray-200 p-5">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm font-semibold text-gray-700">Overall Attendance Rate</span>
          <span className="text-lg font-bold text-gray-900">{session.attendance_percentage}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className={`h-3 rounded-full transition-all ${
              session.attendance_percentage >= 90
                ? 'bg-green-500'
                : session.attendance_percentage >= 75
                ? 'bg-yellow-500'
                : 'bg-red-500'
            }`}
            style={{ width: `${session.attendance_percentage}%` }}
          />
        </div>
        {session.marked_by_name && (
          <p className="text-xs text-gray-600 mt-3">
            Marked by: <span className="font-medium">{session.marked_by_name}</span>
          </p>
        )}
      </div>

      {/* Filters */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
              filter === 'all'
                ? 'bg-school-primary-purple text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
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
            Present ({session.present_count})
          </button>
          <button
            onClick={() => setFilter('absent')}
            className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
              filter === 'absent'
                ? 'bg-red-600 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            Absent ({session.absent_count})
          </button>
          <button
            onClick={() => setFilter('late')}
            className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
              filter === 'late'
                ? 'bg-yellow-600 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            Late ({session.late_count})
          </button>
          <button
            onClick={() => setFilter('excused')}
            className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
              filter === 'excused'
                ? 'bg-blue-600 text-white'
                : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
            }`}
          >
            Excused ({session.excused_count})
          </button>
        </div>

        {/* Search */}
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search students..."
            className="pl-10"
          />
        </div>
      </div>

      {/* Records Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead style={{ backgroundColor: '#D0E76A' }}>
            <tr>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                Student
              </th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                Admission No.
              </th>
              <th className="text-center px-6 py-3 text-sm font-semibold text-gray-900">
                Status
              </th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                Remarks
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredRecords.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-6 py-12 text-center text-gray-500">
                  No records found
                </td>
              </tr>
            ) : (
              filteredRecords.map((record) => (
                <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-900">{record.student_name}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-600">{record.admission_number}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-center gap-2">
                      {getStatusIcon(record.status)}
                      <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold ${
                        record.status === 'present'
                          ? 'bg-green-100 text-green-700'
                          : record.status === 'absent'
                          ? 'bg-red-100 text-red-700'
                          : record.status === 'late'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {record.status}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-600">
                      {record.remarks || '-'}
                    </p>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}