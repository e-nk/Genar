'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { 
  ArrowLeft, Edit, Mail, Phone, MapPin, Calendar, 
  Briefcase, Shield, Plus, X, User, UserCheck 
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface Employee {
  id: number;
  employee_id: string;
  first_name: string;
  last_name: string;
  middle_name: string;
  full_name: string;
  email: string;
  phone: string;
  alternative_phone: string;
  date_of_birth: string;
  gender: string;
  national_id: string;
  address: string;
  branch_name: string;
  employment_type: string;
  employment_status: string;
  date_of_joining: string;
  job_title: string;
  department: string;
  photo: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  emergency_contact_relationship: string;
  notes: string;
  has_system_access: boolean;
  roles: {
    id: number;
    role_id: number;
    role_name: string;
    branch_id: number | null;
    branch_name: string | null;
  }[];
}

interface Role {
  id: number;
  name: string;
  permission_count: number;
}

interface Branch {
  id: number;
  name: string;
}

export default function EmployeeDetailPage() {
  const router = useRouter();
  const params = useParams();
  const employeeId = params.id as string;

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showCreateAccountModal, setShowCreateAccountModal] = useState(false);
  const [availableRoles, setAvailableRoles] = useState<Role[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [assigningRole, setAssigningRole] = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  useEffect(() => {
    fetchEmployee();
  }, [employeeId]);

  const fetchEmployee = async () => {
    try {
      const data = await api.get<Employee>(`/api/school/employees/${employeeId}`);
      setEmployee(data);
    } catch (error) {
      toast.error('Failed to load employee');
      router.push('/school/people/employees');
    } finally {
      setLoading(false);
    }
  };

  const fetchRolesAndBranches = async () => {
    try {
      const [rolesData, branchesData] = await Promise.all([
        api.get<{ roles: Role[] }>('/api/school/roles'),
        api.get<{ branches: Branch[] }>('/api/school/branches')
      ]);
      setAvailableRoles(rolesData.roles);
      setBranches(branchesData.branches);
    } catch (error) {
      toast.error('Failed to load roles and branches');
    }
  };

  const handleAssignRole = async () => {
    if (!selectedRole) {
      toast.error('Please select a role');
      return;
    }

    setAssigningRole(true);
    try {
      const payload: any = { role_id: parseInt(selectedRole) };
      if (selectedBranch) {
        payload.branch_id = parseInt(selectedBranch);
      }

      await api.post(`/api/school/employees/${employeeId}/assign-role`, payload);
      toast.success('Role assigned successfully');
      setShowRoleModal(false);
      setSelectedRole('');
      setSelectedBranch('');
      fetchEmployee();
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign role');
    } finally {
      setAssigningRole(false);
    }
  };

  const handleRemoveRole = async (staffRoleId: number, roleName: string) => {
    if (!confirm(`Remove role "${roleName}"?`)) return;

    try {
      await api.delete(`/api/school/employees/${employeeId}/roles/${staffRoleId}/remove`);
      toast.success('Role removed successfully');
      fetchEmployee();
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove role');
    }
  };

  const handleCreateAccount = async () => {
    if (!password || password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setCreatingAccount(true);
    try {
      await api.post(`/api/school/employees/${employeeId}/create-account`, {
        password,
        confirm_password: confirmPassword
      });
      toast.success('User account created successfully');
      setShowCreateAccountModal(false);
      setPassword('');
      setConfirmPassword('');
      fetchEmployee();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create account');
    } finally {
      setCreatingAccount(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading employee...</p>
        </div>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Employee not found</p>
        <Button onClick={() => router.back()} className="mt-4">Go Back</Button>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-700';
      case 'on_leave': return 'bg-yellow-100 text-yellow-700';
      case 'suspended': return 'bg-red-100 text-red-700';
      case 'terminated': return 'bg-gray-100 text-gray-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.push('/school/people/employees')}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Employees
        </Button>

        <div className="flex items-start justify-between">
          <div className="flex items-center gap-6">
            {employee.photo ? (
              <img
                src={employee.photo}
                alt={employee.full_name}
                className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-lg"
              />
            ) : (
              <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center border-4 border-white shadow-lg">
                <User className="w-12 h-12 text-gray-400" />
              </div>
            )}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{employee.full_name}</h1>
              <div className="flex gap-2 mb-2">
                <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                  {employee.employee_id}
                </span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(employee.employment_status)}`}>
                  {employee.employment_status.replace('_', ' ')}
                </span>
                {employee.has_system_access && (
                  <span className="px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium flex items-center gap-1">
                    <UserCheck className="w-4 h-4" />
                    System Access
                  </span>
                )}
              </div>
              <p className="text-gray-600">{employee.job_title}</p>
              {employee.department && (
                <p className="text-gray-500 text-sm">{employee.department}</p>
              )}
            </div>
          </div>

          <Button
            onClick={() => router.push(`/school/people/employees/${employee.id}/edit`)}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            <Edit className="w-4 h-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Contact & Personal Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Contact Information */}
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Contact Information</h2>
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <Mail className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Email</p>
                  <p className="text-gray-900">{employee.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-5 h-5 text-gray-400" />
                <div>
                  <p className="text-sm text-gray-500">Phone</p>
                  <p className="text-gray-900">{employee.phone}</p>
                </div>
              </div>
              {employee.alternative_phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Alternative Phone</p>
                    <p className="text-gray-900">{employee.alternative_phone}</p>
                  </div>
                </div>
              )}
              {employee.address && (
                <div className="flex items-center gap-3">
                  <MapPin className="w-5 h-5 text-gray-400" />
                  <div>
                    <p className="text-sm text-gray-500">Address</p>
                    <p className="text-gray-900">{employee.address}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Personal Information */}
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Personal Information</h2>
            <div className="grid grid-cols-2 gap-4">
              {employee.date_of_birth && (
                <div>
                  <p className="text-sm text-gray-500">Date of Birth</p>
                  <p className="text-gray-900">{new Date(employee.date_of_birth).toLocaleDateString()}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-gray-500">Gender</p>
                <p className="text-gray-900 capitalize">{employee.gender}</p>
              </div>
              {employee.national_id && (
                <div>
                  <p className="text-sm text-gray-500">National ID</p>
                  <p className="text-gray-900">{employee.national_id}</p>
                </div>
              )}
            </div>
          </div>

          {/* Employment Details */}
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">Employment Details</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Branch</p>
                <p className="text-gray-900">{employee.branch_name}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Employment Type</p>
                <p className="text-gray-900 capitalize">{employee.employment_type.replace('_', ' ')}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Date of Joining</p>
                <p className="text-gray-900">{new Date(employee.date_of_joining).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Status</p>
                <p className="text-gray-900 capitalize">{employee.employment_status.replace('_', ' ')}</p>
              </div>
            </div>
          </div>

          {/* Emergency Contact */}
          {employee.emergency_contact_name && (
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Emergency Contact</h2>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Contact Name</p>
                  <p className="text-gray-900">{employee.emergency_contact_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Contact Phone</p>
                  <p className="text-gray-900">{employee.emergency_contact_phone}</p>
                </div>
                {employee.emergency_contact_relationship && (
                  <div>
                    <p className="text-sm text-gray-500">Relationship</p>
                    <p className="text-gray-900">{employee.emergency_contact_relationship}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Notes */}
          {employee.notes && (
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Notes</h2>
              <p className="text-gray-700 whitespace-pre-wrap">{employee.notes}</p>
            </div>
          )}
        </div>

        {/* Right Column - System Access & Roles */}
        <div className="space-y-6">
          {/* System Access */}
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <h2 className="text-xl font-bold text-gray-900 mb-4">System Access</h2>
            {employee.has_system_access ? (
              <div className="flex items-center gap-3 p-4 bg-green-50 rounded-lg">
                <UserCheck className="w-6 h-6 text-green-600" />
                <div>
                  <p className="font-medium text-green-900">Active Account</p>
                  <p className="text-sm text-green-600">Employee can login to system</p>
                </div>
              </div>
            ) : (
              <div>
                <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg mb-4">
                  <User className="w-6 h-6 text-gray-400" />
                  <div>
                    <p className="font-medium text-gray-900">No System Access</p>
                    <p className="text-sm text-gray-600">Create account to grant access</p>
                  </div>
                </div>
                <Button
                  onClick={() => {
                    setShowCreateAccountModal(true);
                  }}
                  className="w-full bg-school-primary-blue hover:bg-school-primary-violet"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Create User Account
                </Button>
              </div>
            )}
          </div>

          {/* Roles */}
          {employee.has_system_access && (
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">Assigned Roles</h2>
                <Button
                  onClick={() => {
                    fetchRolesAndBranches();
                    setShowRoleModal(true);
                  }}
                  size="sm"
                  variant="outline"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Assign Role
                </Button>
              </div>

              {employee.roles.length > 0 ? (
                <div className="space-y-3">
                  {employee.roles.map(role => (
                    <div
                      key={role.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <Shield className="w-5 h-5 text-blue-600" />
                        <div>
                          <p className="font-medium text-gray-900">{role.role_name}</p>
                          {role.branch_name && (
                            <p className="text-sm text-gray-500">{role.branch_name}</p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleRemoveRole(role.id, role.role_name)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">No roles assigned yet</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Assign Role Modal */}
      {showRoleModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Assign Role</h3>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="role">Select Role *</Label>
                <select
                  id="role"
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Choose a role</option>
                  {availableRoles.map(role => (
                    <option key={role.id} value={role.id}>
                      {role.name} ({role.permission_count} permissions)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="branch">Branch (Optional)</Label>
                <select
                  id="branch"
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">All Branches</option>
                  {branches.map(branch => (
                    <option key={branch.id} value={branch.id}>{branch.name}</option>
                  ))}
                </select>
                <p className="text-sm text-gray-500 mt-1">
                  Leave blank for school-wide role access
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                onClick={() => {
                  setShowRoleModal(false);
                  setSelectedRole('');
                  setSelectedBranch('');
                }}
                variant="outline"
                className="flex-1"
                disabled={assigningRole}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAssignRole}
                disabled={assigningRole || !selectedRole}
                className="flex-1 bg-school-primary-blue hover:bg-school-primary-violet"
              >
                {assigningRole ? 'Assigning...' : 'Assign Role'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Create Account Modal */}
      {showCreateAccountModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-md w-full">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Create User Account</h3>
            
            <div className="space-y-4">
              <div>
                <Label htmlFor="new-password">Password *</Label>
                <input
                  id="new-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  minLength={8}
                  placeholder="Minimum 8 characters"
                />
              </div>

              <div>
                <Label htmlFor="confirm-new-password">Confirm Password *</Label>
                <input
                  id="confirm-new-password"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Re-enter password"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                onClick={() => {
                  setShowCreateAccountModal(false);
                  setPassword('');
                  setConfirmPassword('');
                }}
                variant="outline"
                className="flex-1"
                disabled={creatingAccount}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCreateAccount}
                disabled={creatingAccount}
                className="flex-1 bg-school-primary-blue hover:bg-school-primary-violet"
              >
                {creatingAccount ? 'Creating...' : 'Create Account'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}