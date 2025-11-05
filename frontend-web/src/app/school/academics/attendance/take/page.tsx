'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Check, X, Clock, UserCheck, AlertCircle } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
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

  useEffect(() => {
    fetchClassrooms();
  }, []);

  const fetchClassrooms = async () => {
			try {
					// 1. Update the expected type to match the backend: 'classes'
					const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms');

					// 2. Set the state using the correct key: data.classes
					// 👇 FIX IS HERE:
					setClassrooms(data.classes); // WAS: setClassrooms(data.classrooms);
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
      const data = await api.post<{ session: any }>('/api/school/attendance/sessions/create', {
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

  const filteredRecords = records.filter(record => {
    if (filter === 'all') return true;
    return record.status === filter;
  });

  const stats = {
    total: records.length,
    present: records.filter(r => r.status === 'present').length,
    absent: records.filter(r => r.status === 'absent').length,
    late: records.filter(r => r.status === 'late').length,
    excused: records.filter(r => r.status === 'excused').length,
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Take Attendance</h1>
        <p className="text-gray-600">Mark student attendance for today</p>
      </div>

      {/* Selection Form */}
      {!session && (
        <div className="bg-white rounded-xl p-8 border border-gray-200">
          <div className="max-w-2xl space-y-6">
            <div>
              <Label htmlFor="classroom">Select Classroom *</Label>
              <select
                id="classroom"
                value={selectedClassroom}
                onChange={(e) => setSelectedClassroom(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={loading}
              >
                <option value="">Choose classroom...</option>
                {classrooms.map(classroom => (
                  <option key={classroom.id} value={classroom.id}>
                    {classroom.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <Label htmlFor="date">Date *</Label>
              <input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                disabled={loading}
              />
            </div>

            <Button
              onClick={handleCreateSession}
              disabled={loading || !selectedClassroom}
              className="w-full bg-school-primary-blue hover:bg-school-primary-violet"
            >
              {loading ? 'Loading...' : 'Start Taking Attendance'}
            </Button>
          </div>
        </div>
      )}

      {/* Attendance Marking */}
      {session && (
        <>
          {/* Stats & Actions */}
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{session.classroom_name}</h2>
                <p className="text-sm text-gray-600">
                  {new Date(date).toLocaleDateString('en-US', {
                    weekday: 'long',
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric'
                  })}
                </p>
              </div>
              <div className="flex gap-2">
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
                  className="bg-school-primary-blue hover:bg-school-primary-violet"
                >
                  {saving ? 'Saving...' : 'Save Attendance'}
                </Button>
              </div>
            </div>

            {/* Statistics */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="text-center p-3 bg-gray-50 rounded-lg">
                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                <p className="text-xs text-gray-600">Total</p>
              </div>
              <div className="text-center p-3 bg-green-50 rounded-lg">
                <p className="text-2xl font-bold text-green-600">{stats.present}</p>
                <p className="text-xs text-green-600">Present</p>
              </div>
              <div className="text-center p-3 bg-red-50 rounded-lg">
                <p className="text-2xl font-bold text-red-600">{stats.absent}</p>
                <p className="text-xs text-red-600">Absent</p>
              </div>
              <div className="text-center p-3 bg-yellow-50 rounded-lg">
                <p className="text-2xl font-bold text-yellow-600">{stats.late}</p>
                <p className="text-xs text-yellow-600">Late</p>
              </div>
              <div className="text-center p-3 bg-blue-50 rounded-lg">
                <p className="text-2xl font-bold text-blue-600">{stats.excused}</p>
                <p className="text-xs text-blue-600">Excused</p>
              </div>
            </div>
          </div>

          {/* Filter */}
          <div className="bg-white rounded-xl p-4 border border-gray-200">
            <div className="flex gap-2">
              {[
                { value: 'all', label: 'All Students', count: stats.total },
                { value: 'present', label: 'Present', count: stats.present },
                { value: 'absent', label: 'Absent', count: stats.absent },
                { value: 'late', label: 'Late', count: stats.late },
              ].map(({ value, label, count }) => (
                <button
                  key={value}
                  onClick={() => setFilter(value)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filter === value
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {label} ({count})
                </button>
              ))}
            </div>
          </div>

          {/* Students List */}
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Student
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Admission No.
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-semibold text-gray-600 uppercase">
                      Attendance Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredRecords.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <p className="font-medium text-gray-900">{record.student_name}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {record.admission_number}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2 justify-center">
                          <button
                            onClick={() => updateStatus(record.student, 'present')}
                            className={`p-2 rounded-lg transition-colors ${
                              record.status === 'present'
                                ? 'bg-green-600 text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-green-100 hover:text-green-600'
                            }`}
                            title="Present"
                          >
                            <Check className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => updateStatus(record.student, 'absent')}
                            className={`p-2 rounded-lg transition-colors ${
                              record.status === 'absent'
                                ? 'bg-red-600 text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-red-100 hover:text-red-600'
                            }`}
                            title="Absent"
                          >
                            <X className="w-5 h-5" />
                          </button>
                          <button
                            onClick={() => updateStatus(record.student, 'late')}
                            className={`p-2 rounded-lg transition-colors ${
                              record.status === 'late'
                                ? 'bg-yellow-600 text-white'
                                : 'bg-gray-100 text-gray-600 hover:bg-yellow-100 hover:text-yellow-600'
                            }`}
                            title="Late"
                          >
                            <Clock className="w-5 h-5" />
                          </button>
													<button
														onClick={() => updateStatus(record.student, 'excused')}
														className={`p-2 rounded-lg transition-colors ${
															record.status === 'excused'
																? 'bg-blue-600 text-white'
																: 'bg-gray-100 text-gray-600 hover:bg-blue-100 hover:text-blue-600'
														}`}
														title="Excused"
													>
														<AlertCircle className="w-5 h-5" />
													</button>
                        </div>
												 {record.showRemarks && (
													<input
														type="text"
														value={record.remarks}
														onChange={(e) => updateStatus(record.student, e.target.value)}
														placeholder="Add remarks (optional)"
														className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
													/>
												)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}