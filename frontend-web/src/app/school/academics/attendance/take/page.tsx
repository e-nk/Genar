'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  ArrowLeft, 
  Check, 
  X, 
  Clock, 
  UserCheck, 
  AlertCircle,
  Users,
  Calendar,
  Search
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

interface Classroom {
  id: number;
  name: string;
  code: string;
}

interface AttendanceRecord {
  id: number;
  student: number;
  student_name: string;
  admission_number: string;
  status: string;
  remarks: string;
  showRemarks?: boolean;
}

export default function TakeAttendancePage() {
  const router = useRouter();
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [selectedClassroom, setSelectedClassroom] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [session, setSession] = useState<any>(null);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [filter, setFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchClassrooms();
  }, []);

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms');
      setClassrooms(data.classes);
    } catch (error) {
      toast.error('Failed to load classrooms');
    }
  };

  const handleCreateSession = async () => {
    if (!selectedClassroom) {
      toast.error('Please select a classroom');
      return;
    }

    setLoading(true);
    try {
      const data = await api.post<{ session: any; message?: string }>('/api/school/attendance/sessions/create', {
        classroom_id: parseInt(selectedClassroom),
        date: date
      });

      setSession(data.session);
      setRecords(data.session.records || []);
      toast.success(data.message || 'Attendance session created');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create session');
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = (studentId: number, status: string) => {
    setRecords(records.map(record =>
      record.student === studentId
        ? { ...record, status }
        : record
    ));
  };

  const toggleRemarks = (studentId: number) => {
    setRecords(records.map(record =>
      record.student === studentId
        ? { ...record, showRemarks: !record.showRemarks }
        : record
    ));
  };

  const updateRemarks = (studentId: number, remarks: string) => {
    setRecords(records.map(record =>
      record.student === studentId
        ? { ...record, remarks }
        : record
    ));
  };

  const markAllPresent = () => {
    setRecords(records.map(record => ({ ...record, status: 'present' })));
    toast.success('All students marked present');
  };

  const handleSave = async () => {
    if (!session) return;

    setSaving(true);
    try {
      const payload = {
        records: records.map(r => ({
          student_id: r.student,
          status: r.status,
          remarks: r.remarks || ''
        }))
      };

      await api.post(`/api/school/attendance/sessions/${session.id}/mark`, payload);
      toast.success('Attendance saved successfully');
      router.push('/school/academics/attendance');
    } catch (error: any) {
      toast.error(error.message || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const stats = {
    total: records.length,
    present: records.filter(r => r.status === 'present').length,
    absent: records.filter(r => r.status === 'absent').length,
    late: records.filter(r => r.status === 'late').length,
    excused: records.filter(r => r.status === 'excused').length,
  };

  const filteredRecords = records.filter(record => {
    // Filter by status
    const matchesFilter = filter === 'all' || record.status === filter;
    
    // Filter by search
    const matchesSearch = searchQuery === '' || 
      record.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      record.admission_number.toLowerCase().includes(searchQuery.toLowerCase());
    
    return matchesFilter && matchesSearch;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'present': return 'bg-green-500';
      case 'absent': return 'bg-red-500';
      case 'late': return 'bg-yellow-500';
      case 'excused': return 'bg-blue-500';
      default: return 'bg-gray-300';
    }
  };

  if (loading && !session) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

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
        <h1 className="text-2xl font-bold text-gray-900">Take Attendance</h1>
        <p className="text-sm text-gray-600 mt-1">
          Mark student attendance for your classroom
        </p>
      </div>

      {/* Selection Form (if no session) */}
      {!session && (
        <div className="max-w-2xl mx-auto">
          {/* Lime Green Header */}
          <div 
            className="rounded-t-xl p-5 border"
            style={{ backgroundColor: '#D0E76A', borderColor: '#bcd654' }}
          >
            <div className="flex items-center gap-3">
              <div 
                className="p-2 rounded-lg"
                style={{ backgroundColor: '#bcd654' }}
              >
                <Calendar className="w-6 h-6 text-gray-800" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Select Class & Date</h2>
                <p className="text-sm text-gray-700">Choose a classroom to start taking attendance</p>
              </div>
            </div>
          </div>

          {/* Form */}
          <div className="bg-white rounded-b-xl p-6 border border-t-0 border-gray-200 space-y-5">
            <div>
              <Label htmlFor="classroom" className="text-sm font-medium text-gray-700 mb-2 block">
                Classroom *
              </Label>
              <select
                id="classroom"
                value={selectedClassroom}
                onChange={(e) => setSelectedClassroom(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-transparent text-sm"
                disabled={loading}
              >
                <option value="">Choose classroom...</option>
                {classrooms.map(classroom => (
                  <option key={classroom.id} value={classroom.id}>
                    {classroom.name} ({classroom.code})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="date" className="text-sm font-medium text-gray-700 mb-2 block">
                Date *
              </Label>
              <input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-transparent text-sm"
                disabled={loading}
              />
            </div>

            <Button
              onClick={handleCreateSession}
              disabled={loading || !selectedClassroom}
              className="w-full bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              {loading ? 'Loading...' : 'Start Taking Attendance'}
            </Button>
          </div>
        </div>
      )}

      {/* Attendance Marking (if session exists) */}
      {session && (
        <>
          {/* Compact Header with Info */}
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
                      {new Date(date).toLocaleDateString('en-US', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Stats Bar */}
            <div 
              className="grid grid-cols-5 bg-white border-t"
              style={{ borderColor: '#bcd654' }}
            >
              <div className="text-center p-4 border-r border-gray-200">
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                <p className="text-xs text-gray-600 mt-1">Total</p>
              </div>
              <div className="text-center p-4 border-r border-gray-200">
                <p className="text-2xl font-bold text-green-600">{stats.present}</p>
                <p className="text-xs text-gray-600 mt-1">Present</p>
              </div>
              <div className="text-center p-4 border-r border-gray-200">
                <p className="text-2xl font-bold text-red-600">{stats.absent}</p>
                <p className="text-xs text-gray-600 mt-1">Absent</p>
              </div>
              <div className="text-center p-4 border-r border-gray-200">
                <p className="text-2xl font-bold text-yellow-600">{stats.late}</p>
                <p className="text-xs text-gray-600 mt-1">Late</p>
              </div>
              <div className="text-center p-4">
                <p className="text-2xl font-bold text-blue-600">{stats.excused}</p>
                <p className="text-xs text-gray-600 mt-1">Excused</p>
              </div>
            </div>
          </div>

          {/* Actions & Filters */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              {/* Filter Buttons */}
              <button
                onClick={() => setFilter('all')}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  filter === 'all'
                    ? 'bg-school-primary-purple text-white'
                    : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                All ({records.length})
              </button>
              <button
                onClick={() => setFilter('present')}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  filter === 'present'
                    ? 'bg-green-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                Present ({stats.present})
              </button>
              <button
                onClick={() => setFilter('absent')}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  filter === 'absent'
                    ? 'bg-red-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                Absent ({stats.absent})
              </button>
              <button
                onClick={() => setFilter('late')}
                className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                  filter === 'late'
                    ? 'bg-yellow-600 text-white'
                    : 'bg-white border border-gray-200 text-gray-700 hover:bg-gray-50'
                }`}
              >
                Late ({stats.late})
              </button>
            </div>

            <div className="flex items-center gap-2">
              <Button
                onClick={markAllPresent}
                variant="outline"
                size="sm"
              >
                <UserCheck className="w-4 h-4 mr-2" />
                Mark All Present
              </Button>
              <Button
                onClick={handleSave}
                disabled={saving}
                size="sm"
                className="bg-school-primary-purple hover:bg-school-primary-purple/90"
              >
                {saving ? 'Saving...' : 'Save Attendance'}
              </Button>
            </div>
          </div>

          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name or admission number..."
              className="pl-10"
            />
          </div>

          {/* Students Table */}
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
                  <th className="text-center px-6 py-3 text-sm font-semibold text-gray-900">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredRecords.map((record) => (
                  <>
                    <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-900">{record.student_name}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-gray-600">{record.admission_number}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${getStatusColor(record.status)}`} />
                          <span className="text-sm font-medium text-gray-900 capitalize">
                            {record.status}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => updateStatus(record.student, 'present')}
                            className={`p-1.5 rounded transition-colors ${
                              record.status === 'present'
                                ? 'bg-green-600 text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-green-100 hover:text-green-600'
                            }`}
                            title="Present"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => updateStatus(record.student, 'absent')}
                            className={`p-1.5 rounded transition-colors ${
                              record.status === 'absent'
                                ? 'bg-red-600 text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-red-100 hover:text-red-600'
                            }`}
                            title="Absent"
                          >
                            <X className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => updateStatus(record.student, 'late')}
                            className={`p-1.5 rounded transition-colors ${
                              record.status === 'late'
                                ? 'bg-yellow-600 text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-yellow-100 hover:text-yellow-600'
                            }`}
                            title="Late"
                          >
                            <Clock className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => updateStatus(record.student, 'excused')}
                            className={`p-1.5 rounded transition-colors ${
                              record.status === 'excused'
                                ? 'bg-blue-600 text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600'
                            }`}
                            title="Excused"
                          >
                            <AlertCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => toggleRemarks(record.student)}
                            className="ml-2 px-2 py-1 text-xs rounded bg-gray-100 text-gray-600 hover:bg-gray-200"
                          >
                            {record.showRemarks ? 'Hide' : 'Add'} Note
                          </button>
                        </div>
                      </td>
                    </tr>
                    {record.showRemarks && (
                      <tr>
                        <td colSpan={4} className="px-6 py-3 bg-gray-50">
                          <Input
                            value={record.remarks}
                            onChange={(e) => updateRemarks(record.student, e.target.value)}
                            placeholder="Add remarks for this student..."
                            className="text-sm"
                          />
                        </td>
                      </tr>
                    )}
                  </>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}