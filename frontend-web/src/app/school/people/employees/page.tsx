'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Users, Plus, UserCheck, UserX, Eye, Zap, ChevronDown, Mail, GitBranch, Trash2, X, Loader2, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import { toast } from 'sonner';
import AddStaffModal from '@/components/school/AddStaffModal';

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

  // Selection state
  const [selectedEmployees, setSelectedEmployees] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  // Modals
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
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
  }, []);

  useEffect(() => {
    setSelectAll(selectedEmployees.length === employees.length && employees.length > 0);
  }, [selectedEmployees, employees]);

  const fetchEmployees = async () => {
    try {
      const data = await api.get<{ employees: Employee[]; stats: Stats }>('/api/school/employees');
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

  const handleEmployeeAdded = (employeeId: number) => {
    setShowAddStaffModal(false);
    // Redirect to employee profile
    router.push(`/school/people/employees/${employeeId}`);
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedEmployees([]);
    } else {
      setSelectedEmployees(employees.map(e => e.id));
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
      case 'blocked': return 'bg-red-100 text-red-700';
      case 'inactive': return 'bg-gray-100 text-gray-700';
      case 'terminated': return 'bg-gray-100 text-gray-700';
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
      <div className="space-y-4">
        {/* Header - Compact */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Staff</h1>
            <p className="text-sm text-gray-600">Manage staff and employee information</p>
          </div>
          <div className="flex items-center gap-2">
            {/* Batch Actions */}
            {selectedEmployees.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => setShowBatchMenu(!showBatchMenu)}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors text-sm"
                >
                  <Zap className="w-4 h-4" />
                  Batch ({selectedEmployees.length})
                  <ChevronDown className="w-4 h-4" />
                </button>

                {showBatchMenu && (
                  <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                    <div className="p-2">
                      <button
                        onClick={() => {
                          handleSendLoginMail();
                          setShowBatchMenu(false);
                        }}
                        disabled={submitting}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm disabled:opacity-50"
                      >
                        <Mail className="w-4 h-4" />
                        Send Login Mail
                      </button>
                      <button
                        onClick={() => {
                          setShowCrossBranchModal(true);
                          setShowBatchMenu(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left text-sm"
                      >
                        <GitBranch className="w-4 h-4" />
                        Assign Across Branch
                      </button>
                      <button
                        onClick={() => {
                          handleDeleteSelected();
                          setShowBatchMenu(false);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors text-left text-sm text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                        Delete Selected
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => setShowAddStaffModal(true)}
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity bg-school-primary-blue text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Staff
            </button>
          </div>
        </div>

        {/* Statistics Cards - Compact */}
        {stats && (
          <div className="grid grid-cols-4 gap-3">
            <div className="bg-white rounded-lg p-3 border border-gray-200">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-blue-100 rounded">
                  <Users className="w-4 h-4 text-blue-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-600">Total</p>
                  <p className="text-lg font-bold text-gray-900">{stats.total}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-3 border border-gray-200">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-green-100 rounded">
                  <UserCheck className="w-4 h-4 text-green-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-600">Active</p>
                  <p className="text-lg font-bold text-green-600">{stats.active}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-3 border border-gray-200">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-yellow-100 rounded">
                  <UserX className="w-4 h-4 text-yellow-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-600">On Leave</p>
                  <p className="text-lg font-bold text-yellow-600">{stats.on_leave}</p>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg p-3 border border-gray-200">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-purple-100 rounded">
                  <UserCheck className="w-4 h-4 text-purple-600" />
                </div>
                <div>
                  <p className="text-xs text-gray-600">System Access</p>
                  <p className="text-lg font-bold text-purple-600">{stats.with_system_access}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Employees Table - Compact */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead style={{ backgroundColor: '#D0E76A' }}>
                <tr>
                  <th className="px-3 py-2 text-left">
                    <input
                      type="checkbox"
                      checked={selectAll}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-gray-300 cursor-pointer"
                    />
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Serial #
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Role
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Gender
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Phone
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Email
                  </th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-3 py-2 text-right text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-100">
                {employees.map((employee) => (
                  <tr key={employee.id} className={`hover:bg-gray-50 transition-colors ${
                    selectedEmployees.includes(employee.id) ? 'bg-blue-50' : ''
                  }`}>
                    <td className="px-3 py-2">
                      <input
                        type="checkbox"
                        checked={selectedEmployees.includes(employee.id)}
                        onChange={() => toggleEmployeeSelection(employee.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="w-4 h-4 rounded border-gray-300 cursor-pointer"
                      />
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-sm font-medium text-gray-900">{employee.full_name}</span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-sm text-gray-700">{employee.employee_id}</span>
                    </td>
                    <td className="px-3 py-2">
                      {employee.has_system_access && employee.roles && employee.roles.length > 0 ? (
                        <div className="flex flex-wrap gap-1">
                          {employee.roles.slice(0, 2).map(role => (
                            <span key={role.id} className="px-2 py-0.5 bg-blue-100 text-blue-700 text-xs rounded">
                              {role.name}
                            </span>
                          ))}
                          {employee.roles.length > 2 && (
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-700 text-xs rounded">
                              +{employee.roles.length - 2}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-500">No access</span>
                      )}
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-sm text-gray-900 capitalize">{employee.gender || '-'}</span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-sm text-gray-900">{employee.phone || '-'}</span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-sm text-gray-600">{employee.email || '-'}</span>
                    </td>
                    <td className="px-3 py-2">
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(employee.employment_status)}`}>
                        {employee.employment_status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <div className="flex items-center justify-end">
                        <button
                          onClick={() => router.push(`/school/people/employees/${employee.id}`)}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-lg hover:bg-gray-100 transition-colors"
                          style={{ color: '#1E293B' }}
                        >
                          <Eye className="w-3 h-3" />
                          View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {employees.length === 0 && (
            <div className="text-center py-12">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ backgroundColor: '#D0E76A' }}
              >
                <Users className="w-8 h-8 text-gray-800" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Employees Found</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                Get started by adding your first employee
              </p>
              <button
                onClick={() => setShowAddStaffModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#1E293B' }}
              >
                <Plus className="w-4 h-4" />
                Add Your First Employee
              </button>
            </div>
          )}
        </div>

        {/* Add Staff Modal */}
        {showAddStaffModal && (
          <AddStaffModal
            onClose={() => setShowAddStaffModal(false)}
            onSuccess={handleEmployeeAdded}
          />
        )}

        {/* Cross-Branch Assign Modal */}
        {showCrossBranchModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
              onClick={() => !submitting && setShowCrossBranchModal(false)}
            ></div>

            <div className="relative bg-white rounded-lg shadow-xl w-full max-w-xl overflow-hidden flex flex-col">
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
