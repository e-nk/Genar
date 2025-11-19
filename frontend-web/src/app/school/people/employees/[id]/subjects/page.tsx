'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { User, BookOpen, Filter, Plus, Search } from 'lucide-react';
import Image from 'next/image';

interface Employee {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  photo: string;
  job_title: string;
  email: string;
  phone: string;
  roles: Array<{
    id: number;
    role_name: string;
    branch_name: string;
  }>;
}

interface StaffSubject {
  id: number;
  subject_id: number;
  subject_name: string;
  subject_code: string;
  academic_year: string;
  classroom_id?: number;
  classroom_name?: string;
  assigned_at: string;
}

export default function EmployeeSubjectsPage() {
  const params = useParams();
  const router = useRouter();
  const employeeId = params.id as string;

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [staffSubjects, setStaffSubjects] = useState<StaffSubject[]>([]);
  const [loading, setLoading] = useState(true);
  const [showManageModal, setShowManageModal] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchEmployeeData();
    fetchStaffSubjects();
  }, [employeeId]);

  const fetchEmployeeData = async () => {
    try {
      const response = await fetch(`/api/school/employees/${employeeId}`, {
        credentials: 'include',
      });

      if (!response.ok) throw new Error('Failed to fetch employee');

      const data = await response.json();
      setEmployee(data);
    } catch (error) {
      console.error('Error fetching employee:', error);
    }
  };

  const fetchStaffSubjects = async () => {
    try {
      // TODO: Implement this endpoint after fixing curriculum/subject structure
      // const response = await fetch(`/api/school/employees/${employeeId}/subjects`, {
      //   credentials: 'include',
      // });

      // if (!response.ok) throw new Error('Failed to fetch staff subjects');

      // const data = await response.json();
      // setStaffSubjects(data.subjects || []);

      setStaffSubjects([]); // Placeholder
      setLoading(false);
    } catch (error) {
      console.error('Error fetching staff subjects:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-red-500">Employee not found</div>
      </div>
    );
  }

  const primaryRole = employee.roles && employee.roles.length > 0
    ? employee.roles[0].role_name
    : 'Staff';

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header Section */}
      <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
        <div className="flex items-start justify-between">
          {/* Left: Employee Info */}
          <div className="flex items-start gap-4">
            {/* Profile Photo */}
            <div className="relative w-20 h-20 rounded-full overflow-hidden bg-gray-200 flex-shrink-0">
              {employee.photo ? (
                <Image
                  src={employee.photo}
                  alt={employee.full_name}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-[#D0E76A]">
                  <User className="w-10 h-10 text-gray-600" />
                </div>
              )}
            </div>

            {/* Employee Details */}
            <div>
              <h1 className="text-2xl font-bold text-gray-900">
                {employee.full_name}
              </h1>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-sm text-gray-600">{primaryRole}</span>
                <span className="text-sm text-gray-400">•</span>
                <span className="text-sm text-gray-600">{employee.employee_id}</span>
              </div>
            </div>
          </div>

          {/* Right: Action Buttons */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShowManageModal(true)}
              className="px-4 py-2 bg-[#D0E76A] text-gray-900 rounded-lg hover:bg-[#c5dc5f] transition-colors flex items-center gap-2 font-medium"
            >
              <Plus className="w-4 h-4" />
              Manage Subjects
            </button>
            <button className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors flex items-center gap-2">
              <Filter className="w-4 h-4" />
              Filter
            </button>
          </div>
        </div>
      </div>

      {/* Search and Stats */}
      <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
        <div className="flex items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search subjects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D0E76A] focus:border-transparent"
            />
          </div>
          <div className="text-sm text-gray-600">
            Total Subjects: <span className="font-semibold">{staffSubjects.length}</span>
          </div>
        </div>
      </div>

      {/* Subjects Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-[#D0E76A] text-gray-900">
              <th className="px-6 py-3 text-left text-sm font-semibold">Subject</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Subject Code</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Classroom</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Academic Year</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Assigned Date</th>
              <th className="px-6 py-3 text-left text-sm font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {staffSubjects.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center">
                  <BookOpen className="w-12 h-12 text-gray-300 mx-auto mb-3" />
                  <p className="text-gray-500 font-medium">No subjects assigned yet</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Click "Manage Subjects" to assign subjects to this staff member
                  </p>
                </td>
              </tr>
            ) : (
              staffSubjects.map((subject) => (
                <tr key={subject.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4">
                    <div className="font-medium text-gray-900">{subject.subject_name}</div>
                  </td>
                  <td className="px-6 py-4 text-gray-600">{subject.subject_code}</td>
                  <td className="px-6 py-4 text-gray-600">
                    {subject.classroom_name || '-'}
                  </td>
                  <td className="px-6 py-4 text-gray-600">{subject.academic_year}</td>
                  <td className="px-6 py-4 text-gray-600">
                    {new Date(subject.assigned_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4">
                    <button className="text-red-600 hover:text-red-700 text-sm font-medium">
                      Remove
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Manage Subjects Modal - Placeholder */}
      {showManageModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl">
            {/* Modal Header */}
            <div className="bg-[#D0E76A] px-6 py-4 rounded-t-lg">
              <h2 className="text-xl font-bold text-gray-900">Manage Subjects</h2>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              {/* Academic Year Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Academic Year *
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D0E76A] focus:border-transparent">
                  <option value="">Select Academic Year</option>
                  <option value="2024-2025">2024-2025</option>
                  <option value="2023-2024">2023-2024</option>
                </select>
              </div>

              {/* Action Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Action *
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D0E76A] focus:border-transparent">
                  <option value="">Select Action</option>
                  <option value="add">Add Subject</option>
                  <option value="remove">Remove Subject</option>
                </select>
              </div>

              {/* Subject Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subject *
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#D0E76A] focus:border-transparent">
                  <option value="">Select Subject</option>
                  {/* TODO: Populate from curriculum subjects after fixing structure */}
                </select>
              </div>

              {/* Note */}
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-800">
                  <strong>Note:</strong> This functionality will be implemented after updating the curriculum/classroom/subject structure.
                  Currently, subjects need to be assigned to curriculum first, then classrooms can select from curriculum subjects.
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-200">
              <button
                onClick={() => setShowManageModal(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                disabled
                className="px-4 py-2 bg-gray-300 text-gray-500 rounded-lg cursor-not-allowed"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
