'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { 
  ArrowLeft, 
  Users, 
  BookOpen, 
  User, 
  Edit,
  Building,
  Hash,
  Search,
  Filter,
  Eye,
  UserCircle,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

interface Classroom {
  id: number;
  name: string;
  code: string;
  branch_name: string;
  curriculum_name: string;
  level_name: string;
  teacher_name: string | null;
  capacity: number;
  student_count: number;
  is_active: boolean;
}

interface Student {
  id: number;
  full_name: string;
  admission_number: string;
  gender: string;
  status: string;
  profile_picture: string | null;
  account_balance: number;
  mode_of_learning: string;
}

export default function ClassroomDetailPage() {
  const router = useRouter();
  const params = useParams();
  const classroomId = params.id as string;

  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [studentsLoading, setStudentsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchClassroom();
    fetchStudents();
  }, [classroomId]);

  const fetchClassroom = async () => {
    try {
      const data = await api.get<Classroom>(`/api/school/academics/classrooms/${classroomId}`);
      setClassroom(data);
    } catch (error) {
      toast.error('Failed to load classroom');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    setStudentsLoading(true);
    try {
      const params = new URLSearchParams();
      params.append('classroom', classroomId);
      if (genderFilter) params.append('gender', genderFilter);
      if (statusFilter) params.append('status', statusFilter);
      
      const data = await api.get<{ students: Student[]; count: number }>(
        `/api/school/students?${params.toString()}`
      );
      setStudents(data.students);
    } catch (error) {
      toast.error('Failed to load students');
    } finally {
      setStudentsLoading(false);
    }
  };

  useEffect(() => {
    if (!loading) {
      fetchStudents();
    }
  }, [genderFilter, statusFilter]);

  const filteredStudents = students.filter(student => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      student.full_name.toLowerCase().includes(query) ||
      student.admission_number.toLowerCase().includes(query)
    );
  });

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      active: 'bg-green-100 text-green-700',
      inactive: 'bg-gray-100 text-gray-700',
      suspended: 'bg-red-100 text-red-700',
      graduated: 'bg-blue-100 text-blue-700',
      transferred: 'bg-yellow-100 text-yellow-700',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  const clearFilters = () => {
    setGenderFilter('');
    setStatusFilter('');
    setSearchQuery('');
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading classroom...</p>
        </div>
      </div>
    );
  }

  if (!classroom) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600 mb-4">Classroom not found</p>
        <Button onClick={() => router.back()}>Go Back</Button>
      </div>
    );
  }

  const capacityPercentage = Math.min((classroom.student_count / classroom.capacity) * 100, 100);
  const maleCount = students.filter(s => s.gender === 'male').length;
  const femaleCount = students.filter(s => s.gender === 'female').length;

  return (
    <div className="space-y-6 max-w-[1600px]">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.push('/school/academics/classrooms')}
        className="text-gray-700 hover:text-gray-900 px-0"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Classrooms
      </Button>

      {/* Header - Compact Lime Green */}
      <div 
        className="rounded-lg border overflow-hidden"
        style={{ borderColor: '#bcd654' }}
      >
        <div 
          className="p-5"
          style={{ backgroundColor: '#D0E76A' }}
        >
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1">
              <div 
                className="p-3 rounded-lg"
                style={{ backgroundColor: '#bcd654' }}
              >
                <Users className="w-7 h-7 text-gray-800" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">{classroom.name}</h1>
                <div className="flex items-center gap-3 text-sm text-gray-700 mt-1">
                  <span className="flex items-center gap-1">
                    <Hash className="w-3.5 h-3.5" />
                    {classroom.code}
                  </span>
                  <span>•</span>
                  <span>{classroom.curriculum_name}</span>
                  <span>•</span>
                  <span>{classroom.level_name}</span>
                </div>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/school/academics/classrooms/${classroomId}/edit`)}
              className="bg-white hover:bg-gray-50"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-4 bg-white border-t" style={{ borderColor: '#bcd654' }}>
          <div className="p-4 text-center border-r border-gray-200">
            <div className="flex items-center justify-center gap-2 mb-1">
              <Users className="w-4 h-4 text-gray-600" />
              <p className="text-xs font-medium text-gray-600">Total Students</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{classroom.student_count}</p>
          </div>
          <div className="p-4 text-center border-r border-gray-200">
            <div className="flex items-center justify-center gap-2 mb-1">
              <User className="w-4 h-4 text-blue-600" />
              <p className="text-xs font-medium text-gray-600">Male</p>
            </div>
            <p className="text-2xl font-bold text-blue-600">{maleCount}</p>
          </div>
          <div className="p-4 text-center border-r border-gray-200">
            <div className="flex items-center justify-center gap-2 mb-1">
              <User className="w-4 h-4 text-pink-600" />
              <p className="text-xs font-medium text-gray-600">Female</p>
            </div>
            <p className="text-2xl font-bold text-pink-600">{femaleCount}</p>
          </div>
          <div className="p-4 text-center">
            <div className="flex items-center justify-center gap-2 mb-1">
              <BookOpen className="w-4 h-4 text-gray-600" />
              <p className="text-xs font-medium text-gray-600">Capacity</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{classroom.capacity}</p>
          </div>
        </div>
      </div>

      {/* Quick Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Teacher */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <User className="w-5 h-5 text-purple-700" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-600">Class Teacher</p>
              <p className="text-sm font-medium text-gray-900 truncate">
                {classroom.teacher_name || 'Not assigned'}
              </p>
            </div>
          </div>
        </div>

        {/* Capacity Usage */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="w-5 h-5 text-blue-700" />
            </div>
            <div className="flex-1">
              <p className="text-xs text-gray-600">Capacity Usage</p>
              <p className="text-sm font-medium text-gray-900">
                {Math.round(capacityPercentage)}%
              </p>
            </div>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className={`h-2 rounded-full transition-all ${
                capacityPercentage >= 90
                  ? 'bg-red-600'
                  : capacityPercentage >= 70
                  ? 'bg-yellow-500'
                  : 'bg-green-600'
              }`}
              style={{ width: `${capacityPercentage}%` }}
            />
          </div>
        </div>

        {/* Branch */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <Building className="w-5 h-5 text-green-700" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-gray-600">Branch</p>
              <p className="text-sm font-medium text-gray-900 truncate">
                {classroom.branch_name}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Students Section */}
      <div className="bg-white rounded-lg border border-gray-200">
        {/* Header */}
        <div 
          className="p-5 border-b"
          style={{ borderColor: '#bcd654' }}
        >
          <div className="flex items-center justify-between gap-4 mb-4">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Students</h2>
              <p className="text-sm text-gray-600 mt-0.5">
                {filteredStudents.length} student{filteredStudents.length !== 1 ? 's' : ''} in this classroom
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowFilters(!showFilters)}
            >
              <Filter className="w-4 h-4 mr-2" />
              Filters
            </Button>
          </div>

          {/* Search & Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or admission number..."
                className="pl-10"
              />
            </div>

            {showFilters && (
              <div className="flex gap-3 items-end">
                <div className="flex-1">
                  <label className="text-xs font-medium text-gray-700 block mb-1">Gender</label>
                  <select
                    value={genderFilter}
                    onChange={(e) => setGenderFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                  >
                    <option value="">All</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label className="text-xs font-medium text-gray-700 block mb-1">Status</label>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                  >
                    <option value="">All</option>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                    <option value="suspended">Suspended</option>
                    <option value="transferred">Transferred</option>
                    <option value="graduated">Graduated</option>
                  </select>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={clearFilters}
                >
                  Clear
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Students List */}
        <div className="p-5">
          {studentsLoading ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-gray-600 text-sm">Loading students...</p>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-12">
              <UserCircle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 mb-2">
                {searchQuery || genderFilter || statusFilter
                  ? 'No students match your filters'
                  : 'No students in this classroom yet'}
              </p>
              {(searchQuery || genderFilter || statusFilter) && (
                <Button variant="outline" size="sm" onClick={clearFilters} className="mt-2">
                  Clear Filters
                </Button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase">
                      Student
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase">
                      Admission No.
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase">
                      Gender
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase">
                      Status
                    </th>
                    <th className="text-left px-4 py-3 text-xs font-semibold text-gray-700 uppercase">
                      Mode
                    </th>
                    <th className="text-right px-4 py-3 text-xs font-semibold text-gray-700 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                            {student.profile_picture ? (
                              <img
                                src={student.profile_picture}
                                alt={student.full_name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <User className="w-5 h-5 text-gray-500" />
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{student.full_name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-gray-900 font-mono">{student.admission_number}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-gray-900 capitalize">{student.gender}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-1 text-xs font-medium rounded ${getStatusColor(student.status)}`}>
                          {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-sm text-gray-900 capitalize">{student.mode_of_learning}</p>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => router.push(`/school/students/${student.id}`)}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors inline-flex items-center gap-1 text-sm"
                          title="View Student"
                        >
                          <Eye className="w-4 h-4" />
                          View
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
    </div>
  );
}