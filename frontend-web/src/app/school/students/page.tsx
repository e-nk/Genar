'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Users, Search, Filter, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

interface Student {
  id: number;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  gender: string;
  admission_number: string;
  classroom_name: string | null;
  status: string;
  mode_of_learning: string;
  account_balance: number;
  profile_picture: string | null;
}

interface Classroom {
  id: number;
  name: string;
  code: string;
}

export default function StudentsPage() {
  const router = useRouter();
  const [students, setStudents] = useState<Student[]>([]);
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [filters, setFilters] = useState({
    status: '',
    gender: '',
    classroom: '',
    mode_of_learning: '',
    order_by: 'admission_number',
  });

  useEffect(() => {
    fetchStudents();
    fetchClassrooms();
  }, [filters]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.status) params.append('status', filters.status);
      if (filters.gender) params.append('gender', filters.gender);
      if (filters.classroom) params.append('classroom', filters.classroom);
      if (filters.mode_of_learning) params.append('mode_of_learning', filters.mode_of_learning);
      params.append('order_by', filters.order_by);

      const data = await api.get<{ students: Student[]; count: number }>(
        `/api/school/students?${params.toString()}`
      );
      setStudents(data.students);
    } catch (error) {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classrooms: Classroom[] }>('/api/school/academics/classrooms');
      setClassrooms(data.classrooms);
    } catch (error) {
      console.error('Failed to load classrooms');
    }
  };

  const filteredStudents = students.filter(student => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      student.full_name.toLowerCase().includes(query) ||
      student.admission_number.toLowerCase().includes(query)
    );
  });

  const clearFilters = () => {
    setFilters({
      status: '',
      gender: '',
      classroom: '',
      mode_of_learning: '',
      order_by: 'admission_number',
    });
  };

  const getStatusColor = (status: string) => {
    const colors: { [key: string]: string } = {
      active: 'bg-green-100 text-green-700',
      inactive: 'bg-gray-100 text-gray-700',
      suspended: 'bg-red-100 text-red-700',
      graduated: 'bg-blue-100 text-blue-700',
      transferred: 'bg-yellow-100 text-yellow-700',
      alumni: 'bg-purple-100 text-purple-700',
      deceased: 'bg-gray-100 text-gray-500',
    };
    return colors[status] || 'bg-gray-100 text-gray-700';
  };

  if (loading) {
		return (
			<div className="space-y-6">
				{/* Header */}
				<div className="flex items-center justify-between">
					<div>
						<h1 className="text-3xl font-bold text-gray-900 mb-2">Students</h1>
						<p className="text-gray-600">Loading students...</p>
					</div>
				</div>

				{/* Search & Filters skeleton */}
				<div className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse">
					<div className="h-10 bg-gray-200 rounded" />
				</div>

				{/* Students List Skeleton */}
				<StudentListSkeleton />
			</div>
		);
	}

	function StudentListSkeleton() {
		return (
			<div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
				<div className="overflow-x-auto">
					<table className="w-full">
						<thead className="bg-gray-50 border-b border-gray-200">
							<tr>
								<th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Student</th>
								<th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Admission No.</th>
								<th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Gender</th>
								<th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Classroom</th>
								<th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Mode</th>
								<th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Balance</th>
								<th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Status</th>
								<th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">Action</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-gray-200">
							{[1, 2, 3, 4, 5].map((i) => (
								<tr key={i} className="animate-pulse">
									<td className="px-6 py-4">
										<div className="flex items-center gap-3">
											<div className="w-10 h-10 rounded-full bg-gray-200" />
											<div className="h-4 bg-gray-200 rounded w-32" />
										</div>
									</td>
									<td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-24" /></td>
									<td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-16" /></td>
									<td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-20" /></td>
									<td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-16" /></td>
									<td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-20" /></td>
									<td className="px-6 py-4"><div className="h-4 bg-gray-200 rounded w-16" /></td>
									<td className="px-6 py-4 text-right"><div className="h-8 bg-gray-200 rounded w-16 ml-auto" /></td>
								</tr>
							))}
						</tbody>
					</table>
				</div>
			</div>
		);
	}

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Students</h1>
          <p className="text-gray-600">
            {students.length} student{students.length !== 1 ? 's' : ''} enrolled
          </p>
        </div>
        <Button
          onClick={() => router.push('/school/students/create')}
          className="bg-school-primary-blue hover:bg-school-primary-violet"
        >
          <Plus className="w-5 h-5 mr-2" />
          Add Student
        </Button>
      </div>

      {/* Search & Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <Input
                placeholder="Search by name or admission number..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          {/* Filter Toggle */}
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2"
          >
            <Filter className="w-4 h-4" />
            Filters
            {(filters.status || filters.gender || filters.classroom || filters.mode_of_learning) && (
              <span className="w-2 h-2 bg-blue-600 rounded-full" />
            )}
          </Button>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All</option>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="suspended">Suspended</option>
                  <option value="graduated">Graduated</option>
                  <option value="transferred">Transferred</option>
                  <option value="alumni">Alumni</option>
                </select>
              </div>

              {/* Gender Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Gender</label>
                <select
                  value={filters.gender}
                  onChange={(e) => setFilters({ ...filters, gender: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              {/* Classroom Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Classroom</label>
                <select
                  value={filters.classroom}
                  onChange={(e) => setFilters({ ...filters, classroom: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All</option>
                  {classrooms.map(classroom => (
                    <option key={classroom.id} value={classroom.id}>
                      {classroom.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Mode Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Mode</label>
                <select
                  value={filters.mode_of_learning}
                  onChange={(e) => setFilters({ ...filters, mode_of_learning: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All</option>
                  <option value="day">Day</option>
                  <option value="boarding">Boarding</option>
                </select>
              </div>
            </div>

            {/* Order By & Clear */}
            <div className="flex items-center justify-between mt-4">
              <div className="flex items-center gap-2">
                <label className="text-sm font-medium text-gray-700">Order by:</label>
                <select
                  value={filters.order_by}
                  onChange={(e) => setFilters({ ...filters, order_by: e.target.value })}
                  className="px-3 py-1.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="admission_number">Admission Number (A-Z)</option>
                  <option value="-admission_number">Admission Number (Z-A)</option>
                  <option value="name">Name (A-Z)</option>
                  <option value="-name">Name (Z-A)</option>
                </select>
              </div>

              {(filters.status || filters.gender || filters.classroom || filters.mode_of_learning) && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  <X className="w-4 h-4 mr-2" />
                  Clear Filters
                </Button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Students List */}
      {filteredStudents.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">No Students Found</h3>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            {searchQuery || filters.status || filters.gender || filters.classroom || filters.mode_of_learning
              ? 'No students match your search or filters. Try adjusting your criteria.'
              : 'Get started by adding your first student.'}
          </p>
          {!searchQuery && !filters.status && (
            <Button
              onClick={() => router.push('/school/students/create')}
              className="bg-school-primary-blue hover:bg-school-primary-violet"
            >
              <Plus className="w-5 h-5 mr-2" />
              Add Your First Student
            </Button>
          )}
        </div>
      ) : (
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
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Gender
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Classroom
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Mode
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Balance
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
                {filteredStudents.map((student) => (
                  <tr key={student.id} className="hover:bg-gray-50 cursor-pointer">
                    <td className="px-6 py-4" onClick={() => router.push(`/school/students/${student.id}`)}>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-semibold">
                          {student.first_name[0]}{student.last_name[0]}
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{student.full_name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {student.admission_number}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 capitalize">
                      {student.gender}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {student.classroom_name || '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600 capitalize">
                      {student.mode_of_learning}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`font-medium ${student.account_balance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                        KES {Math.abs(student.account_balance).toLocaleString()}
                      </span>
                      {student.account_balance < 0 && (
                        <span className="text-xs text-red-600 block">Owes</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium capitalize ${getStatusColor(student.status)}`}>
                        {student.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/school/students/${student.id}`)}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}