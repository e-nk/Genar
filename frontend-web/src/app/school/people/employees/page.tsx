'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, Plus, Search, Filter, UserCheck, UserX, Eye, Zap, ChevronDown, Mail, GitBranch, Trash2, X, Loader2, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import { toast } from 'sonner';

interface Employee {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  full_name: string;
  email: string;
  phone: string;
  photo: string;
  job_title: string;
  department: string;
  branch_name: string;
  employment_type: string;
  employment_status: string;
  has_system_access: boolean;
  classroom_count?: number;
  roles?: { id: number; name: string }[];
  gender?: string;
}

interface Branch {
  id: number;
  name: string;
}

interface Stats {
  total: number;
  active: number;
  on_leave: number;
  with_system_access: number;
}

export default function EmployeesPage() {
  const router = useRouter();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Selection state
  const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  // Modals
  const [showBatchMenu, setShowBatchMenu] = useState(false);
  const [showCrossBranchModal, setShowCrossBranchModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  // Data for dropdowns
  const [branches, setBranches] = useState<Branch[]>([]);

  // Batch action states
  const [targetBranch, setTargetBranch] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchEmployees();
    fetchBranches();
  }, [statusFilter]);

  useEffect(() => {
    setSelectAll(selectedEmployees.length === employees.length && employees.length > 0);
  }, [selectedEmployees, employees]);

  const fetchEmployees = async () => {
    try {
      const params: any = {};
      if (statusFilter) params.status = statusFilter;

      const data = await api.get<{ employees: Employee[]; stats: Stats }>(`/api/school/employees?${new URLSearchParams(params)}`);
      setEmployees(data.employees);
      setStats(data.stats);
    } catch (error) {
      toast.error('Failed to load employees');
    } finally {
      setLoading(false);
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

  const filteredEmployees = employees.filter(emp => {
		if (!searchTerm) return true;

		const searchLower = searchTerm.toLowerCase();
		return (
			(emp.full_name?.toLowerCase() || '').includes(searchLower) ||
			(emp.employee_id?.toLowerCase() || '').includes(searchLower) ||
			(emp.email?.toLowerCase() || '').includes(searchLower) ||
			(emp.job_title?.toLowerCase() || '').includes(searchLower) ||
			(emp.department?.toLowerCase() || '').includes(searchLower)
		);
	});

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedEmployees([]);
    } else {
      setSelectedEmployees(filteredEmployees.map(e => e.id));
    }
  };

  const toggleEmployeeSelection = (employeeId: number) => {
    if (selectedEmployees.includes(employeeId)) {
      setSelectedEmployees(selectedEmployees.filter(id => id !== employeeId));
    } else {
      setSelectedEmployees([...selectedEmployees, employeeId]);
    }
  };

  const handleSendLoginMail = async () => {
    if (selectedEmployees.length === 0) {
      toast.error('Please select at least one employee');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post('/api/school/employees/send-login-mail/', {
        employee_ids: selectedEmployees,
      });

      toast.success(response.message || 'Login mails sent successfully');
      setSelectedEmployees([]);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send login mails');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCrossBranchAssign = async () => {
    if (!targetBranch) {
      toast.error('Please select a target branch');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post('/api/school/employees/cross-branch-assign/', {
        employee_ids: selectedEmployees,
        target_branch: targetBranch,
      });

      toast.success(response.message || 'Employees assigned to new branch successfully');
      setShowCrossBranchModal(false);
      setTargetBranch(null);
      setSelectedEmployees([]);
      fetchEmployees();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to assign employees to new branch');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSelected = () => {
    if (selectedEmployees.length === 0) {
      toast.error('Please select at least one employee');
      return;
    }
    toast.warning('This action cannot be undone');
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      await api.post('/api/school/employees/batch-delete/', {
        employee_ids: selectedEmployees,
      });

      toast.success('Employees deleted successfully');
      setShowDeleteModal(false);
      setSelectedEmployees([]);
      fetchEmployees();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete employees');
    } finally {
      setDeleting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-700';
      case 'on_leave': return 'bg-yellow-100 text-yellow-700';
      case 'suspended': return 'bg-red-100 text-red-700';
      case 'terminated': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getEmploymentTypeColor = (type: string) => {
    switch (type) {
      case 'full_time': return 'bg-blue-100 text-blue-700';
      case 'part_time': return 'bg-purple-100 text-purple-700';
      case 'contract': return 'bg-orange-100 text-orange-700';
      case 'intern': return 'bg-pink-100 text-pink-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading employees...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  return (
    <A4Container>
      <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Employees</h1>
          <p className="text-gray-600">Manage staff and employee information</p>
        </div>
        <div className="flex items-center gap-2">
          {/* Batch Actions - show when employees are selected */}
          {selectedEmployees.length > 0 && (
            <div className="relative">
              <button
                onClick={() => setShowBatchMenu(!showBatchMenu)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors text-sm"
              >
                <Zap className="w-4 h-4" />
                Batch Action ({selectedEmployees.length})
                <ChevronDown className="w-4 h-4" />
              </button>

              {/* Dropdown Menu */}
              {showBatchMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                  <div className="p-2">
                    <button
                      onClick={() => {
                        handleSendLoginMail();
                        setShowBatchMenu(false);
                      }}
                      disabled={submitting}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left disabled:opacity-50"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Send Login Mail</span>
                    </button>
                    <button
                      onClick={() => {
                        setShowCrossBranchModal(true);
                        setShowBatchMenu(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                    >
                      <GitBranch className="w-4 h-4" />
                      <span>Assign Across Branch</span>
                    </button>
                    <button
                      onClick={() => {
                        handleDeleteSelected();
                        setShowBatchMenu(false);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors text-left text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Delete Selected</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            onClick={() => router.push('/school/people/employees/create')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity bg-school-primary-blue"
          >
            <Plus className="w-5 h-5" />
            Add Employee
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Total Employees</p>
                <p className="text-3xl font-bold text-gray-900">{stats.total}</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <Users className="w-8 h-8 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">Active</p>
                <p className="text-3xl font-bold text-green-600">{stats.active}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <UserCheck className="w-8 h-8 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">On Leave</p>
                <p className="text-3xl font-bold text-yellow-600">{stats.on_leave}</p>
              </div>
              <div className="p-3 bg-yellow-100 rounded-lg">
                <UserX className="w-8 h-8 text-yellow-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 mb-1">System Access</p>
                <p className="text-3xl font-bold text-purple-600">{stats.with_system_access}</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <UserCheck className="w-8 h-8 text-purple-600" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name, ID, email, or job title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          {/* Status Filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 appearance-none"
            >
              <option value="">All Statuses</option>
              <option value="active">Active</option>
              <option value="on_leave">On Leave</option>
              <option value="suspended">Suspended</option>
              <option value="terminated">Terminated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Employees Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={selectAll}
                    onChange={toggleSelectAll}
                    className="w-4 h-4 rounded border-gray-300 cursor-pointer"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employee
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Role
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Gender
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Phone
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredEmployees.map((employee) => (
                <tr key={employee.id} className={`hover:bg-gray-50 ${
                  selectedEmployees.includes(employee.id) ? 'bg-blue-50' : ''
                }`}>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={selectedEmployees.includes(employee.id)}
                      onChange={() => toggleEmployeeSelection(employee.id)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-4 h-4 rounded border-gray-300 cursor-pointer"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      {employee.photo ? (
                        <img
                          src={employee.photo}
                          alt={employee.full_name}
                          className="w-10 h-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                          <span className="text-gray-600 font-medium">
                            {employee.first_name[0]}{employee.last_name[0]}
                          </span>
                        </div>
                      )}
                      <div>
                        <p className="font-medium text-gray-900">{employee.full_name}</p>
                        <p className="text-sm text-gray-500">{employee.employee_id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
										{employee.has_system_access && employee.roles && employee.roles.length > 0 ? (
											<div className="flex flex-wrap gap-1">
												{employee.roles.slice(0, 2).map(role => (
													<span key={role.id} className="px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded">
														{role.name}
													</span>
												))}
												{employee.roles.length > 2 && (
													<span className="px-2 py-1 bg-gray-100 text-gray-700 text-xs rounded">
														+{employee.roles.length - 2}
													</span>
												)}
											</div>
										) : (
											<span className="text-xs text-gray-500">No access</span>
										)}
									</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-900 capitalize">{employee.gender || '-'}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-900">{employee.phone || '-'}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className="text-sm text-gray-600">{employee.email || '-'}</span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <button
                      onClick={() => router.push(`/school/people/employees/${employee.id}`)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors text-gray-700"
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

        {filteredEmployees.length === 0 && (
          <div className="text-center py-12">
            <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">No Employees Found</h3>
            <p className="text-gray-600 mb-6">
              {searchTerm ? 'Try adjusting your search' : 'Get started by adding your first employee'}
            </p>
            {!searchTerm && (
              <button
                onClick={() => router.push('/school/people/employees/create')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity bg-school-primary-blue"
              >
                <Plus className="w-5 h-5" />
                Add Employee
              </button>
            )}
          </div>
        )}
      </div>

      {/* Cross-Branch Assign Modal */}
      {showCrossBranchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !submitting && setShowCrossBranchModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-xl overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Cross-Branch Assign</h2>
              <button
                type="button"
                onClick={() => !submitting && setShowCrossBranchModal(false)}
                disabled={submitting}
                className="p-1 hover:bg-lime-200 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Target Branch <span className="text-red-500">*</span>
                </label>
                <select
                  value={targetBranch?.toString() || ''}
                  onChange={(e) => setTargetBranch(e.target.value ? parseInt(e.target.value) : null)}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
                >
                  <option value="">Select target branch...</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCrossBranchModal(false)}
                disabled={submitting}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCrossBranchAssign}
                disabled={submitting}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {submitting ? (
                  <>
                    <Loader2 className="inline-block w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Submit'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !deleting && setShowDeleteModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-red-50 border-b border-red-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">Delete Employees?</h2>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setShowDeleteModal(false)}
                disabled={deleting}
                className="p-1 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-3">
              <p className="text-sm text-gray-700">
                You are about to delete <strong>{selectedEmployees.length}</strong> employee{selectedEmployees.length !== 1 ? 's' : ''}. This action will:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 pl-2">
                <li>Remove selected employees from the system</li>
                <li>Affect all data associated with these employees</li>
              </ul>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm font-semibold text-red-900">
                  This action cannot be undone. Are you sure you want to proceed?
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-red-600"
              >
                {deleting ? (
                  <>
                    <Loader2 className="inline-block w-4 h-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="inline-block w-4 h-4 mr-2" />
                    Yes, Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
      </div>
    </A4Container>
  );
}