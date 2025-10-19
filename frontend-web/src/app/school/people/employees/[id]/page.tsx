'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { 
  ArrowLeft, Edit, Mail, Phone, MapPin, Calendar, 
  Briefcase, Shield, Plus, X, User, UserCheck, BookOpen, Users, DollarSign, Trash2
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
  is_active: boolean;
  roles: {
    id: number;
    role_id: number;
    role_name: string;
    branch_id: number | null;
    branch_name: string | null;
  }[];
  classrooms: {
    id: number;
    name: string;
    code: string;
    curriculum: string;
    level: string;
    capacity: number;
    student_count: number;
  }[];
  linked_students: {
    id: number;
    student: number;
    student_name: string;
    student_admission_number: string;
    student_class: {
      id: number;
      name: string;
      code: string;
    } | null;
    relationship: string;
    is_primary_contact: boolean;
    can_pickup: boolean;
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

interface Student {
  id: number;
  admission_number: string;
  full_name: string;
  current_class: {
    id: number;
    name: string;
  } | null;
}

interface Classroom {
  id: number;
  name: string;
  code: string;
  curriculum: string;
  level: string;
  current_teacher: {
    id: number;
    name: string;
  } | null;
}

export default function EmployeeDetailPage() {
  const router = useRouter();
  const params = useParams();
  const employeeId = params.id as string;

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showCreateAccountModal, setShowCreateAccountModal] = useState(false);
  const [showLinkStudentModal, setShowLinkStudentModal] = useState(false);
  const [showAssignClassroomsModal, setShowAssignClassroomsModal] = useState(false);
  
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [relationship, setRelationship] = useState('guardian');
  const [isPrimaryContact, setIsPrimaryContact] = useState(false);
  const [canPickup, setCanPickup] = useState(true);
  const [linkingStudent, setLinkingStudent] = useState(false);
	const [studentSearch, setStudentSearch] = useState('');
  
  const [availableClassrooms, setAvailableClassrooms] = useState<Classroom[]>([]);
  const [assignedClassrooms, setAssignedClassrooms] = useState<Classroom[]>([]);
  const [selectedClassrooms, setSelectedClassrooms] = useState<number[]>([]);
  const [assigningClassrooms, setAssigningClassrooms] = useState(false);
  
  const [financialSummary, setFinancialSummary] = useState<any[]>([]);
  
  const [availableRoles, setAvailableRoles] = useState<Role[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [assigningRole, setAssigningRole] = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [activeTab, setActiveTab] = useState<'overview' | 'classrooms' | 'students' | 'roles'>('overview');

  useEffect(() => {
    fetchEmployee();
    fetchLinkedStudents();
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

  const fetchLinkedStudents = async () => {
    try {
      const data = await api.get<any>(`/api/school/employees/${employeeId}/students`);
      setFinancialSummary(data.financial_summary || []);
    } catch (error) {
      console.error('Failed to fetch linked students:', error);
    }
  };

 const fetchAvailableStudents = async () => {
		try {
			const data = await api.get<any>('/api/school/students');
			setStudents(data.students || []);
		} catch (error) {
			toast.error('Failed to load students');
		}
	};
	// Filter students based on search
	const filteredStudentsForLink = students.filter(student => {
		if (!studentSearch) return true;
		const searchLower = studentSearch.toLowerCase();
		return (
			(student.full_name?.toLowerCase() || '').includes(searchLower) ||
			(student.admission_number?.toLowerCase() || '').includes(searchLower)
		);
	});

  const fetchAvailableClassrooms = async () => {
    try {
      const data = await api.get<any>(`/api/school/employees/${employeeId}/available-classrooms`);
      setAvailableClassrooms(data.available || []);
      setAssignedClassrooms(data.assigned || []);
      // Pre-select already assigned classrooms
      setSelectedClassrooms(data.assigned.map((c: Classroom) => c.id));
    } catch (error) {
      toast.error('Failed to load classrooms');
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
      await api.delete(`/api/school/employees/${employeeId}/remove-role/${staffRoleId}`);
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
      await api.post(`/api/school/employees/${employeeId}/create-user`, {
        password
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

  const handleLinkStudent = async () => {
    if (!selectedStudent) {
      toast.error('Please select a student');
      return;
    }

    setLinkingStudent(true);
    try {
      await api.post(`/api/school/employees/${employeeId}/students/link`, {
        student_id: parseInt(selectedStudent),
        relationship,
        is_primary_contact: isPrimaryContact,
        can_pickup: canPickup
      });
      toast.success('Student linked successfully');
      setShowLinkStudentModal(false);
      setSelectedStudent('');
      setRelationship('guardian');
      setIsPrimaryContact(false);
      setCanPickup(true);
      fetchEmployee();
      fetchLinkedStudents();
    } catch (error: any) {
      toast.error(error.message || 'Failed to link student');
    } finally {
      setLinkingStudent(false);
    }
  };

  const handleUnlinkStudent = async (linkId: number, studentName: string) => {
    if (!confirm(`Unlink ${studentName}?`)) return;

    try {
      await api.delete(`/api/school/employees/${employeeId}/students/${linkId}`);
      toast.success('Student unlinked successfully');
      fetchEmployee();
      fetchLinkedStudents();
    } catch (error: any) {
      toast.error(error.message || 'Failed to unlink student');
    }
  };

  const handleAssignClassrooms = async () => {
    setAssigningClassrooms(true);
    try {
      await api.post(`/api/school/employees/${employeeId}/assign-classrooms`, {
        classroom_ids: selectedClassrooms
      });
      toast.success('Classrooms assigned successfully');
      setShowAssignClassroomsModal(false);
      fetchEmployee();
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign classrooms');
    } finally {
      setAssigningClassrooms(false);
    }
  };

  const handleUnassignClassroom = async (classroomId: number, classroomName: string) => {
    if (!confirm(`Unassign ${classroomName}?`)) return;

    try {
      await api.delete(`/api/school/employees/${employeeId}/classrooms/${classroomId}`);
      toast.success('Classroom unassigned successfully');
      fetchEmployee();
    } catch (error: any) {
      toast.error(error.message || 'Failed to unassign classroom');
    }
  };

  const handleDeactivate = async () => {
    if (!confirm('Are you sure you want to deactivate this employee?')) return;

    try {
      await api.delete(`/api/school/employees/${employeeId}`);
      toast.success('Employee deactivated successfully');
      router.push('/school/people/employees');
    } catch (error: any) {
      if (error.message) {
        toast.error(error.message);
      } else {
        toast.error('Failed to deactivate employee');
      }
    }
  };

  const handleReactivate = async () => {
    try {
      await api.post(`/api/school/employees/${employeeId}/reactivate`);
      toast.success('Employee reactivated successfully');
      fetchEmployee();
    } catch (error) {
      toast.error('Failed to reactivate employee');
    }
  };

  const toggleClassroomSelection = (classroomId: number) => {
    setSelectedClassrooms(prev => 
      prev.includes(classroomId)
        ? prev.filter(id => id !== classroomId)
        : [...prev, classroomId]
    );
  };

  const getFinancialStatus = (studentId: number) => {
    return financialSummary.find(s => s.student_id === studentId);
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

          <div className="flex items-center gap-2">
            {!employee.is_active ? (
              <Button
                onClick={handleReactivate}
                className="bg-green-600 hover:bg-green-700"
              >
                Reactivate
              </Button>
            ) : (
              <>
                <Button
                  onClick={() => router.push(`/school/people/employees/${employee.id}/edit`)}
                  className="bg-school-primary-blue hover:bg-school-primary-violet"
                >
                  <Edit className="w-4 h-4 mr-2" />
                  Edit
                </Button>
                <Button
                  onClick={handleDeactivate}
                  variant="outline"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Deactivate
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Status Warning */}
      {!employee.is_active && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-700 font-medium">⚠️ This employee is deactivated</p>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-6">
          {[
            { key: 'overview', label: 'Overview' },
            { key: 'classrooms', label: `Classrooms (${employee.classrooms?.length || 0})` },
            { key: 'students', label: `Children (${employee.linked_students?.length || 0})` },
            { key: 'roles', label: `Roles (${employee.roles?.length || 0})` }
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`pb-3 px-1 font-medium ${
                activeTab === tab.key
                  ? 'border-b-2 border-school-primary-blue text-school-primary-blue'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column */}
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

          {/* Right Column */}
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

            {/* Quick Stats */}
            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <h2 className="text-xl font-bold text-gray-900 mb-4">Quick Stats</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <BookOpen className="w-5 h-5 text-blue-600" />
                    <span className="text-gray-700">Classrooms</span>
                  </div>
                  <span className="font-bold text-blue-600">{employee.classrooms?.length || 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Users className="w-5 h-5 text-green-600" />
                    <span className="text-gray-700">Children</span>
                  </div>
                  <span className="font-bold text-green-600">{employee.linked_students?.length || 0}</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-purple-600" />
                    <span className="text-gray-700">Roles</span>
                  </div>
                  <span className="font-bold text-purple-600">{employee.roles?.length || 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'classrooms' && (
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="p-6 border-b flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Assigned Classrooms</h2>
            <Button
              onClick={() => {
                fetchAvailableClassrooms();
                setShowAssignClassroomsModal(true);
              }}
              className="bg-school-primary-blue hover:bg-school-primary-violet"
            >
              <BookOpen className="w-4 h-4 mr-2" />
              Manage Classrooms
            </Button>
          </div>

          {!employee.classrooms || employee.classrooms.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <BookOpen className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p>No classrooms assigned yet</p>
            </div>
          ) : (
            <div className="divide-y">
              {employee.classrooms.map((classroom) => (
                <div key={classroom.id} className="p-4 hover:bg-gray-50 flex items-center justify-between">
                  <div>
                    <h3 className="font-medium text-gray-900">{classroom.name}</h3>
                    <p className="text-sm text-gray-600">
                      {classroom.curriculum} • {classroom.level} • Code: {classroom.code}
                    </p>
                    <p className="text-sm text-gray-500 mt-1">
                      Students: {classroom.student_count || 0}/{classroom.capacity}
                    </p>
                  </div>
                  <button
                    onClick={() => handleUnassignClassroom(classroom.id, classroom.name)}
                    className="text-red-600 hover:text-red-700"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'students' && (
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="p-6 border-b flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Linked Students (Children)</h2>
            <Button
              onClick={() => {
                fetchAvailableStudents();
                setShowLinkStudentModal(true);
              }}
              className="bg-school-primary-blue hover:bg-school-primary-violet"
            >
              <Plus className="w-4 h-4 mr-2" />
              Link Student
            </Button>
          </div>

          {!employee.linked_students || employee.linked_students.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <Users className="w-12 h-12 mx-auto mb-4 text-gray-400" />
							<p>No students linked yet</p>
            </div>
          ) : (
            <div className="divide-y">
              {employee.linked_students.map((link) => {
                const financial = getFinancialStatus(link.student);
                return (
                  <div key={link.id} className="p-4 hover:bg-gray-50">
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <div>
                            <h3 className="font-medium text-gray-900">{link.student_name}</h3>
                            <p className="text-sm text-gray-600">
                              {link.student_admission_number} • {link.student_class?.name || 'No Class'}
                            </p>
                          </div>
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                            {link.relationship}
                          </span>
                          {link.is_primary_contact && (
                            <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs font-medium">
                              Primary
                            </span>
                          )}
                          {link.can_pickup && (
                            <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs font-medium">
                              Can Pickup
                            </span>
                          )}
                        </div>

                        {financial && (
                          <div className="flex items-center gap-2 mt-2">
                            <DollarSign className="w-4 h-4 text-gray-400" />
                            <div className="text-sm">
                              <span className="text-gray-600">Fee Balance: </span>
                              <span className={`font-medium ${
                                financial.status === 'overdue' ? 'text-red-600' :
                                financial.status === 'clear' ? 'text-green-600' :
                                'text-gray-600'
                              }`}>
                                KES {financial.total_balance.toLocaleString()}
                              </span>
                              {financial.status === 'overdue' && (
                                <span className="ml-2 px-2 py-0.5 bg-red-100 text-red-700 rounded text-xs">
                                  Overdue
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleUnlinkStudent(link.id, link.student_name)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'roles' && (
        <div className="bg-white rounded-xl border border-gray-200">
          <div className="p-6 border-b flex items-center justify-between">
            <h2 className="text-xl font-bold text-gray-900">Assigned Roles & Permissions</h2>
            {employee.has_system_access && (
              <Button
                onClick={() => {
                  fetchRolesAndBranches();
                  setShowRoleModal(true);
                }}
                className="bg-school-primary-blue hover:bg-school-primary-violet"
              >
                <Plus className="w-4 h-4 mr-2" />
                Assign Role
              </Button>
            )}
          </div>

          {!employee.has_system_access ? (
            <div className="p-12 text-center text-gray-500">
              <Shield className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p className="mb-4">Employee needs system access before assigning roles</p>
              <Button
                onClick={() => setShowCreateAccountModal(true)}
                className="bg-school-primary-blue hover:bg-school-primary-violet"
              >
                Create User Account
              </Button>
            </div>
          ) : employee.roles.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <Shield className="w-12 h-12 mx-auto mb-4 text-gray-400" />
              <p>No roles assigned yet</p>
            </div>
          ) : (
            <div className="divide-y">
              {employee.roles.map((role) => (
                <div key={role.id} className="p-4 hover:bg-gray-50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Shield className="w-5 h-5 text-purple-600" />
                    <div>
                      <h3 className="font-medium text-gray-900">{role.role_name}</h3>
                      <p className="text-sm text-gray-600">
                        {role.branch_name || 'All Branches'}
                      </p>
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
          )}
        </div>
      )}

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

      {/* Link Student Modal */}
{showLinkStudentModal && (
  <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
    <div className="bg-white rounded-xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
      <h3 className="text-xl font-bold text-gray-900 mb-4">Link Student</h3>
      
      <div className="space-y-4">
        {/* Search Students */}
        <div>
          <Label htmlFor="student-search">Search Student</Label>
          <div className="relative">
            <input
              id="student-search"
              type="text"
              value={studentSearch}
              onChange={(e) => setStudentSearch(e.target.value)}
              placeholder="Search by name or admission number..."
              className="w-full px-3 py-2 pr-10 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {studentSearch && (
              <button
                onClick={() => setStudentSearch('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Student Selection */}
        	<div>
							<Label>Select Student *</Label>
							<div className="mt-2 max-h-48 overflow-y-auto border border-gray-300 rounded-lg">
								{filteredStudentsForLink.length === 0 ? (
									<div className="p-4 text-center text-gray-500">
										No students found
									</div>
								) : (
									<div className="divide-y">
										{filteredStudentsForLink.map(student => (
											<label
												key={student.id}
												className={`flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer ${
													selectedStudent === student.id.toString() ? 'bg-blue-50' : ''
												}`}
											>
												<input
													type="radio"
													name="student"
													value={student.id}
													checked={selectedStudent === student.id.toString()}
													onChange={(e) => setSelectedStudent(e.target.value)}
													className="text-blue-600"
												/>
												<div className="flex-1">
													<p className="font-medium text-gray-900">{student.full_name}</p>
													<p className="text-sm text-gray-600">
														{student.admission_number}
														{student.current_class && ` • ${student.current_class.name}`}
													</p>
												</div>
											</label>
										))}
									</div>
								)}
							</div>
						</div>

						<div>
							<Label htmlFor="relationship">Relationship *</Label>
							<select
								id="relationship"
								value={relationship}
								onChange={(e) => setRelationship(e.target.value)}
								className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
							>
								<option value="father">Father</option>
								<option value="mother">Mother</option>
								<option value="guardian">Guardian</option>
								<option value="sibling">Sibling</option>
								<option value="other">Other</option>
							</select>
						</div>

						<div className="space-y-2">
							<label className="flex items-center gap-2">
								<input
									type="checkbox"
									checked={isPrimaryContact}
									onChange={(e) => setIsPrimaryContact(e.target.checked)}
									className="rounded border-gray-300"
								/>
								<span className="text-sm text-gray-700">Primary Contact</span>
							</label>

							<label className="flex items-center gap-2">
								<input
									type="checkbox"
									checked={canPickup}
									onChange={(e) => setCanPickup(e.target.checked)}
									className="rounded border-gray-300"
								/>
								<span className="text-sm text-gray-700">Can Pick Up Student</span>
							</label>
						</div>
					</div>

					<div className="flex gap-3 mt-6">
						<Button
							onClick={() => {
								setShowLinkStudentModal(false);
								setSelectedStudent('');
								setStudentSearch('');
								setRelationship('guardian');
								setIsPrimaryContact(false);
								setCanPickup(true);
							}}
							variant="outline"
							className="flex-1"
							disabled={linkingStudent}
						>
							Cancel
						</Button>
						<Button
							onClick={handleLinkStudent}
							disabled={linkingStudent || !selectedStudent}
							className="flex-1 bg-school-primary-blue hover:bg-school-primary-violet"
						>
							{linkingStudent ? 'Linking...' : 'Link Student'}
						</Button>
					</div>
				</div>
			</div>
		)}

      {/* Assign Classrooms Modal */}
      {showAssignClassroomsModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <h3 className="text-xl font-bold text-gray-900 mb-4">Manage Classrooms</h3>
            
            <div className="space-y-4">
              {/* Currently Assigned */}
              {assignedClassrooms.length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Currently Assigned ({assignedClassrooms.length})</h4>
                  <div className="space-y-2">
                    {assignedClassrooms.map((classroom) => (
                      <label
                        key={classroom.id}
                        className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedClassrooms.includes(classroom.id)}
                          onChange={() => toggleClassroomSelection(classroom.id)}
                          className="rounded border-gray-300"
                        />
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{classroom.name}</p>
                          <p className="text-sm text-gray-600">
                            {classroom.curriculum} • {classroom.level} • {classroom.code}
                          </p>
                        </div>
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs">
                          Assigned
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Available Classrooms */}
              {availableClassrooms.length > 0 && (
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Available Classrooms ({availableClassrooms.length})</h4>
                  <div className="space-y-2">
                    {availableClassrooms.map((classroom) => (
                      <label
                        key={classroom.id}
                        className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedClassrooms.includes(classroom.id)}
                          onChange={() => toggleClassroomSelection(classroom.id)}
                          className="rounded border-gray-300"
                        />
                        <div className="flex-1">
                          <p className="font-medium text-gray-900">{classroom.name}</p>
                          <p className="text-sm text-gray-600">
                            {classroom.curriculum} • {classroom.level} • {classroom.code}
                          </p>
                          {classroom.current_teacher && (
                            <p className="text-xs text-orange-600 mt-1">
                              Currently: {classroom.current_teacher.name}
                            </p>
                          )}
                        </div>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {assignedClassrooms.length === 0 && availableClassrooms.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <BookOpen className="w-12 h-12 mx-auto mb-2 text-gray-400" />
                  <p>No classrooms available in this branch</p>
                </div>
              )}
            </div>

            <div className="flex gap-3 mt-6 pt-6 border-t">
              <Button
                onClick={() => {
                  setShowAssignClassroomsModal(false);
                  setSelectedClassrooms([]);
                }}
                variant="outline"
                className="flex-1"
                disabled={assigningClassrooms}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAssignClassrooms}
                disabled={assigningClassrooms}
                className="flex-1 bg-school-primary-blue hover:bg-school-primary-violet"
              >
                {assigningClassrooms ? 'Saving...' : `Assign ${selectedClassrooms.length} Classroom(s)`}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
