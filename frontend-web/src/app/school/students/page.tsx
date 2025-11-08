'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Plus,
  Search,
  Filter,
  Eye,
  Hash,
  Calendar,
  AlertCircle,
  CheckCircle,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

// ===== INTERFACES =====
interface Student {
  id: number;
  first_name: string;
  last_name: string;
  middle_name?: string;
  admission_number: string;
  email?: string;
  phone?: string;
  date_of_birth?: string;
  gender: string;
  enrollment_date?: string;
  status: string;
  classroom_name?: string;
  mode_of_learning: string;
  account_balance: number;
}

interface Classroom {
  id: number;
  name: string;
  code: string;
}

interface Branch {
  id: number;
  name: string;
}

// ===== MAIN COMPONENT =====
export default function StudentsPage() {
  const router = useRouter();
  
  const [students, setStudents] = useState<Student[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedClassroom, setSelectedClassroom] = useState('all');
  const [selectedBranch, setSelectedBranch] = useState('all');
  const [selectedGender, setSelectedGender] = useState('all');
  const [selectedMode, setSelectedMode] = useState('all');
  const [showFilters, setShowFilters] = useState(false);
  
  // Data for filters
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);

  useEffect(() => {
    fetchStudents();
    fetchClasses();
    fetchBranches();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [students, searchQuery, selectedStatus, selectedClassroom, selectedBranch, selectedGender, selectedMode]);

  const fetchStudents = async () => {
    try {
      const data = await api.get<{ students: Student[] }>('/api/school/students');
      setStudents(data.students);
      setFilteredStudents(data.students);
    } catch (error) {
      toast.error('Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  const fetchClasses = async () => {
    try {
      const data = await api.get<{ classrooms: Classroom[] }>('/api/school/academics/classrooms');
      setClasses(data.classrooms || []);
    } catch (error) {
      console.error('Failed to load classes');
    }
  };

  const fetchBranches = async () => {
    try {
      const data = await api.get<{ branches: Branch[] }>('/api/school/branches');
      setBranches(data.branches || []);
    } catch (error) {
      console.error('Failed to load branches');
    }
  };

  const applyFilters = () => {
    let filtered = [...students];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (student) =>
          student.first_name.toLowerCase().includes(query) ||
          student.last_name.toLowerCase().includes(query) ||
          student.admission_number.toLowerCase().includes(query) ||
          student.email?.toLowerCase().includes(query) ||
          student.phone?.includes(query)
      );
    }

    // Status filter
    if (selectedStatus !== 'all') {
      filtered = filtered.filter((student) => student.status === selectedStatus);
    }

    // Classroom filter
    if (selectedClassroom !== 'all') {
      filtered = filtered.filter((student) => student.classroom_name === selectedClassroom);
    }

    // Gender filter (New)
    if (selectedGender !== 'all') {
        filtered = filtered.filter((student) => student.gender.toLowerCase() === selectedGender);
    }

    // Mode of Learning filter (New)
    if (selectedMode !== 'all') {
        filtered = filtered.filter((student) => student.mode_of_learning.toLowerCase() === selectedMode);
    }


    setFilteredStudents(filtered);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedStatus('all');
    setSelectedClassroom('all');
    setSelectedBranch('all');
    setSelectedGender('all');
    setSelectedMode('all');
    setShowFilters(false);
  };

  // 1. UPDATED: Uses standard Tailwind classes for your requested colors (purple/green/red)
  const getBalanceColorClasses = (balance: number) => {
    // If > 0, Student has Credit (Purple)
    if (balance > 0) return 'bg-purple-100 text-purple-700 border-purple-300';
    // If == 0, Paid Up (Green)
    if (balance === 0) return 'bg-green-100 text-green-700 border-green-300';
    // If < 0, Student Owes (Red)
    return 'bg-red-100 text-red-700 border-red-300';
  };

  // 2. SIMPLIFIED: Returns only the absolute value, formatted
  const formatBalance = (balance: number) => {
    return Math.abs(balance).toLocaleString(undefined, { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    });
  };

  // 3. Status Text (Used to show if it's "Credit" or "Owing")
  const getBalanceStatusText = (balance: number) => {
    if (balance > 0) return 'Credit';
    if (balance === 0) return 'Paid';
    return 'Owing';
  };
  
  // NOTE: getBalanceIcon has been removed as per the request to simplify to just color/text.


  const activeFiltersCount = [
    searchQuery,
    selectedStatus !== 'all' ? selectedStatus : null,
    selectedClassroom !== 'all' ? selectedClassroom : null,
    selectedBranch !== 'all' ? selectedBranch : null,
    selectedGender !== 'all' ? selectedGender : null,
    selectedMode !== 'all' ? selectedMode : null,
  ].filter(Boolean).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading students...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-[1400px] mx-auto">
      {/* Header with Stats */}
      <div className="rounded-lg border overflow-hidden" style={{ borderColor: '#bcd654' }}>
        <div className="p-5" style={{ backgroundColor: '#D0E76A' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-3 rounded-lg" style={{ backgroundColor: '#bcd654' }}>
                <Users className="w-7 h-7 text-gray-800" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Students</h1>
                <p className="text-sm text-gray-700">Manage student records and information</p>
              </div>
            </div>
            <Button
              onClick={() => router.push('/school/students/create')}
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Student
            </Button>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-4 bg-white border-t" style={{ borderColor: '#bcd654' }}>
          <div className="p-3 text-center border-r border-gray-200">
            <p className="text-xs font-medium text-gray-600 mb-1">Total Students</p>
            <p className="text-lg font-bold text-gray-900">{students.length}</p>
          </div>
          <div className="p-3 text-center border-r border-gray-200">
            <p className="text-xs font-medium text-gray-600 mb-1">Active</p>
            <p className="text-lg font-bold text-green-600">
              {students.filter((s) => s.status === 'active').length}
            </p>
          </div>
          <div className="p-3 text-center border-r border-gray-200">
            <p className="text-xs font-medium text-gray-600 mb-1">Inactive</p>
            <p className="text-lg font-bold text-gray-600">
              {students.filter((s) => s.status === 'inactive').length}
            </p>
          </div>
          <div className="p-3 text-center">
            <p className="text-xs font-medium text-gray-600 mb-1">Showing</p>
            <p className="text-lg font-bold text-school-primary-purple">{filteredStudents.length}</p>
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex gap-3">
          {/* Search */}
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              type="text"
              placeholder="Search by name, admission number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>

          {/* Filter Toggle */}
          <Button
            variant="outline"
            onClick={() => setShowFilters(!showFilters)}
            className={activeFiltersCount > 0 ? 'border-school-primary-purple' : ''}
          >
            <Filter className="w-4 h-4 mr-2" />
            Filters
            {activeFiltersCount > 0 && (
              <span className="ml-2 bg-school-primary-purple text-white text-xs px-2 py-0.5 rounded-full">
                {activeFiltersCount}
              </span>
            )}
          </Button>

          {activeFiltersCount > 0 && (
            <Button variant="ghost" onClick={clearFilters} size="sm">
              <X className="w-4 h-4 mr-1" />
              Clear
            </Button>
          )}
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-4 pt-4 border-t border-gray-200">
            {/* Status Filter */}
            <div>
              <Label className="text-xs font-medium mb-2 block">Status</Label>
              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="graduated">Graduated</option>
                <option value="transferred">Transferred</option>
              </select>
            </div>

            {/* Gender Filter (Restored) */}
            <div>
              <Label className="text-xs font-medium mb-2 block">Gender</Label>
              <select
                value={selectedGender}
                onChange={(e) => setSelectedGender(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
              >
                <option value="all">All Genders</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>

            {/* Mode of Learning Filter (Restored) */}
            <div>
              <Label className="text-xs font-medium mb-2 block">Mode</Label>
              <select
                value={selectedMode}
                onChange={(e) => setSelectedMode(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
              >
                <option value="all">All Modes</option>
                <option value="day">Day</option>
                <option value="boarding">Boarding</option>
              </select>
            </div>


            {/* Classroom Filter */}
            <div>
              <Label className="text-xs font-medium mb-2 block">Classroom</Label>
              <select
                value={selectedClassroom}
                onChange={(e) => setSelectedClassroom(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
              >
                <option value="all">All Classrooms</option>
                {classes.map((classroom) => (
                  <option key={classroom.id} value={classroom.name}>
                    {classroom.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Branch Filter */}
            <div>
              <Label className="text-xs font-medium mb-2 block">Branch</Label>
              <select
                value={selectedBranch}
                onChange={(e) => setSelectedBranch(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
              >
                <option value="all">All Branches</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.name}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Students List - Compact */}
      {filteredStudents.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-blue-600" />
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Students Found</h3>
          <p className="text-gray-600 mb-6">
            {searchQuery || activeFiltersCount > 0
              ? 'Try adjusting your filters'
              : 'Get started by adding your first student'}
          </p>
          {!searchQuery && activeFiltersCount === 0 && (
            <Button
              onClick={() => router.push('/school/students/create')}
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add First Student
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead style={{ backgroundColor: '#D0E76A' }}>
              <tr>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Admission No.
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Student Name
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Gender
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Classroom
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Mode
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Balance
                </th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-gray-900">
                  Status
                </th>
                <th className="text-right px-4 py-3 text-xs font-semibold text-gray-900">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredStudents.map((student) => (
                <tr
                  key={student.id}
                  className="hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => router.push(`/school/students/${student.id}`)}
                >
                  {/* Admission Number */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <Hash className="w-3.5 h-3.5 text-gray-400" />
                      <span className="text-sm font-semibold text-gray-900">
                        {student.admission_number}
                      </span>
                    </div>
                  </td>

                  {/* Student Info */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-school-primary-purple text-white flex items-center justify-center text-sm font-semibold flex-shrink-0">
                        {student.first_name[0]}
                        {student.last_name[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900 truncate">
                          {student.first_name} {student.middle_name} {student.last_name}
                        </p>
                        {student.date_of_birth && (
                          <p className="text-xs text-gray-500 flex items-center gap-1">
                            <Calendar className="w-3 h-3" />
                            {new Date(student.date_of_birth).toLocaleDateString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Gender (Restored) */}
                  <td className="px-4 py-3">
                    <span className="text-sm text-gray-900 font-medium capitalize">
                      {student.gender}
                    </span>
                  </td>

                  {/* Classroom */}
                  <td className="px-4 py-3">
                    {student.classroom_name ? (
                      <span className="text-sm text-gray-900 font-medium">
                        {student.classroom_name}
                      </span>
                    ) : (
                      <span className="text-xs text-gray-400">Not assigned</span>
                    )}
                  </td>

                  {/* Mode (Restored) */}
                  <td className="px-4 py-3">
                    <span className="text-sm text-gray-900 font-medium capitalize">
                      {student.mode_of_learning}
                    </span>
                  </td>

                  {/* Balance (SIMPLIFIED) */}
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-xs font-semibold ${getBalanceColorClasses(
                        student.account_balance
                      )}`}
                    >
                      {/* Displays: Credit: KSh 500.00 OR Owing: KSh 1,000.00 */}
                      {getBalanceStatusText(student.account_balance)}: KSh {formatBalance(student.account_balance)}
                    </span>
                  </td>

                  {/* Status */}
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                        student.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : student.status === 'inactive'
                          ? 'bg-gray-100 text-gray-700'
                          : student.status === 'graduated'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-orange-100 text-orange-700'
                      }`}
                    >
                      {student.status === 'active' && <CheckCircle className="w-3 h-3" />}
                      {student.status.charAt(0).toUpperCase() + student.status.slice(1)}
                    </span>
                  </td>

                  {/* Actions */}
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/school/students/${student.id}`);
                        }}
                        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                        title="View Details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}