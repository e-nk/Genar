'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import {
  Upload, X, Users, FileText, BookOpen, Shield,
  SquarePen, Loader2, User
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import { useConfirm } from '@/components/ui/confirm-dialog';
import EditStaffModal from '@/components/school/EditStaffModal';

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
  created_at: string;
  updated_at: string;
  roles: {
    id: number;
    role_id: number;
    role_name: string;
    branch_id: number | null;
    branch_name: string | null;
  }[];
  linked_students: LinkedStudent[];
}

interface LinkedStudent {
  id: number;
  student: number;
  student_name: string;
  student_photo: string | null;
  student_gender: string;
  student_admission_number: string;
  student_class: {
    id: number;
    name: string;
    code: string;
  } | null;
  relationship: string;
  is_primary_contact: boolean;
  can_pickup: boolean;
  is_emergency_contact: boolean;
  is_notifiable: boolean;
  account_balance: number;
  status: string;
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

interface FinanceSettings {
  currency_code: string;
  currency_symbol: string;
}

export default function EmployeeDetailPage() {
  const router = useRouter();
  const params = useParams();
  const employeeId = params.id as string;
  const confirm = useConfirm();

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [financeSettings, setFinanceSettings] = useState<FinanceSettings | null>(null);

  // Photo upload state
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [selectedPhoto, setSelectedPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Link student modal state
  const [showLinkStudentModal, setShowLinkStudentModal] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [relationship, setRelationship] = useState('guardian');
  const [isPrimaryContact, setIsPrimaryContact] = useState(false);
  const [canPickup, setCanPickup] = useState(true);
  const [isEmergencyContact, setIsEmergencyContact] = useState(false);
  const [isNotifiable, setIsNotifiable] = useState(true);
  const [linkingStudent, setLinkingStudent] = useState(false);
  const [studentSearch, setStudentSearch] = useState('');

  // Assign role modal state
  const [showAssignRoleModal, setShowAssignRoleModal] = useState(false);
  const [roles, setRoles] = useState<any[]>([]);
  const [selectedRole, setSelectedRole] = useState('');
  const [assigningRole, setAssigningRole] = useState(false);

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);

  useEffect(() => {
    fetchEmployee();
    fetchFinanceSettings();
  }, [employeeId]);

  const fetchEmployee = async () => {
    try {
      const data = await api.get<Employee>(`/api/school/employees/${employeeId}`);
      setEmployee(data);
    } catch (error) {
      toast.error('Failed to load employee');
    } finally {
      setLoading(false);
    }
  };

  const fetchFinanceSettings = async () => {
    try {
      const data = await api.get<FinanceSettings>('/api/school/finance/settings');
      setFinanceSettings(data);
    } catch (error) {
      console.error('Failed to load finance settings');
    }
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedPhoto(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePhotoUpload = async () => {
    if (!selectedPhoto) {
      toast.error('Please select a photo');
      return;
    }

    setUploadingPhoto(true);

    try {
      // Upload photo to R2
      const formData = new FormData();
      formData.append('photo', selectedPhoto);
      formData.append('entity_type', 'employees');

      const photoResponse = await api.upload<{ photo_url: string }>(
        '/api/school/students/upload-photo',
        formData
      );

      // Update employee with new photo URL
      await api.patch(`/api/school/employees/${employeeId}`, {
        photo: photoResponse.photo_url
      });

      toast.success('Photo uploaded successfully');
      setShowPhotoModal(false);
      setSelectedPhoto(null);
      setPhotoPreview(null);
      fetchEmployee();
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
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

  const filteredStudentsForLink = students.filter(student => {
    if (!studentSearch) return true;
    const searchLower = studentSearch.toLowerCase();
    return (
      (student.full_name?.toLowerCase() || '').includes(searchLower) ||
      (student.admission_number?.toLowerCase() || '').includes(searchLower)
    );
  });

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
        can_pickup: canPickup,
        is_emergency_contact: isEmergencyContact,
        is_notifiable: isNotifiable
      });
      toast.success('Student linked successfully');
      setShowLinkStudentModal(false);
      setSelectedStudent('');
      setRelationship('guardian');
      setIsPrimaryContact(false);
      setCanPickup(true);
      setIsEmergencyContact(false);
      setIsNotifiable(true);
      setStudentSearch('');
      fetchEmployee();
    } catch (error: any) {
      toast.error(error.message || 'Failed to link student');
    } finally {
      setLinkingStudent(false);
    }
  };

  const handleUnlinkStudent = async (linkId: number, studentName: string) => {
    const confirmed = await confirm({
      title: 'Unlink Student',
      message: `Are you sure you want to unlink ${studentName}?`,
      confirmText: 'Unlink',
      variant: 'warning',
    });
    if (!confirmed) return;

    try {
      await api.delete(`/api/school/employees/${employeeId}/students/${linkId}`);
      toast.success('Student unlinked successfully');
      fetchEmployee();
    } catch (error: any) {
      toast.error(error.message || 'Failed to unlink student');
    }
  };

  const handleDelete = async () => {
    const confirmed = await confirm({
      title: 'Delete Employee',
      message: 'Are you sure you want to delete this employee? This action cannot be undone.',
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (!confirmed) return;

    try {
      await api.delete(`/api/school/employees/${employeeId}`);
      toast.success('Employee deleted successfully');
      router.push('/school/people/employees');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete employee');
    }
  };

  const handleSendLoginMail = async () => {
    if (!employee?.has_system_access) {
      toast.error('Employee does not have system access');
      return;
    }

    try {
      await api.post(`/api/school/employees/${employeeId}/send-credentials`);
      toast.success('Login credentials sent successfully');
    } catch (error: any) {
      toast.error(error.message || 'Failed to send login mail');
    }
  };

  const fetchRoles = async () => {
    try {
      const data = await api.get('/api/school/roles');
      // Handle different response structures
      if (Array.isArray(data)) {
        setRoles(data);
      } else if (data.roles && Array.isArray(data.roles)) {
        setRoles(data.roles);
      } else if (data.results && Array.isArray(data.results)) {
        setRoles(data.results);
      } else {
        setRoles([]);
      }
    } catch (error: any) {
      toast.error(error.message || 'Failed to load roles');
      setRoles([]);
    }
  };

  const handleAssignRole = async () => {
    if (!selectedRole) {
      toast.error('Please select a role');
      return;
    }

    setAssigningRole(true);
    try {
      await api.post(`/api/school/employees/${employeeId}/assign-role/`, {
        role_id: parseInt(selectedRole),
        branch_id: null // Assign to all branches
      });
      toast.success('Role assigned successfully');
      setShowAssignRoleModal(false);
      setSelectedRole('');
      fetchEmployee();
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign role');
    } finally {
      setAssigningRole(false);
    }
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading employee...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  if (!employee) {
    return (
      <A4Container>
        <div className="text-center py-12">
          <p className="text-gray-600">Employee not found</p>
          <Button onClick={() => router.push('/school/people/employees')} className="mt-4">
            Go to Employees
          </Button>
        </div>
      </A4Container>
    );
  }

  return (
    <A4Container>
      <div className="space-y-6">
        {/* Header Section */}
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <div className="bg-[#D0E76A] px-6 py-4">
            <div className="flex items-start gap-6">
              {/* Profile Photo */}
              <div className="flex-shrink-0">
                <div
                  onClick={() => setShowPhotoModal(true)}
                  className="relative cursor-pointer group"
                  title={employee.photo ? 'Change photo' : 'Set photo'}
                >
                  {employee.photo ? (
                    <Image
                      src={employee.photo}
                      alt={employee.full_name}
                      width={120}
                      height={120}
                      className="w-30 h-30 rounded-full object-cover border-4 border-white shadow-lg"
                    />
                  ) : (
                    <div className="w-30 h-30 rounded-full bg-school-primary-navy flex items-center justify-center text-white font-bold text-3xl shadow-lg">
                      {employee.first_name[0]}{employee.last_name[0]}
                    </div>
                  )}
                  {/* Overlay on hover */}
                  <div className="absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/50 transition-all flex items-center justify-center pointer-events-none">
                    <Upload className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </div>

              {/* Employee Info */}
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900 mb-1">{employee.full_name}</h1>
                <p className="text-lg font-semibold text-gray-700 mb-2">
                  {employee.job_title}
                </p>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span>{employee.employee_id}</span>
                  <span>•</span>
                  <span className={`px-2 py-1 rounded text-xs font-medium ${
                    employee.has_system_access
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-700'
                  }`}>
                    {employee.has_system_access ? 'System Access' : 'No System Access'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - 2/3 width */}
          <div className="lg:col-span-2 space-y-6">
            {/* Staff Details Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Staff Details</h3>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600">Role</p>
                    <p className="font-medium text-gray-900">
                      {employee.roles?.map(r => r.role_name).join(', ') || 'No role assigned'}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Gender</p>
                    <p className="font-medium text-gray-900 capitalize">{employee.gender}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Email</p>
                    <p className="font-medium text-gray-900">{employee.email || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Phone</p>
                    <p className="font-medium text-gray-900">{employee.phone}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Alternative Phone</p>
                    <p className="font-medium text-gray-900">{employee.alternative_phone || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">National ID</p>
                    <p className="font-medium text-gray-900">{employee.national_id || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Date of Birth</p>
                    <p className="font-medium text-gray-900">
                      {employee.date_of_birth ? new Date(employee.date_of_birth).toLocaleDateString() : 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Branch</p>
                    <p className="font-medium text-gray-900">{employee.branch_name}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Employment Type</p>
                    <p className="font-medium text-gray-900 capitalize">{employee.employment_type?.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Status</p>
                    <p className="font-medium text-gray-900 capitalize">{employee.employment_status?.replace('_', ' ')}</p>
                  </div>
                  <div>
                    <p className="text-gray-600">Date of Joining</p>
                    <p className="font-medium text-gray-900">
                      {new Date(employee.date_of_joining).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Department</p>
                    <p className="font-medium text-gray-900">{employee.department || 'N/A'}</p>
                  </div>
                  <div className="col-span-2">
                    <p className="text-gray-600">Address</p>
                    <p className="font-medium text-gray-900">{employee.address || 'N/A'}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Students Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Students / Children</h3>
                <Button
                  variant="outline"
                  size="sm"
                  className="bg-white"
                  onClick={() => {
                    fetchAvailableStudents();
                    setShowLinkStudentModal(true);
                  }}
                >
                  <Users className="w-4 h-4 mr-1" />
                  Link Student
                </Button>
              </div>
              <div className="overflow-x-auto">
                {!employee.linked_students || employee.linked_students.length === 0 ? (
                  <p className="text-center py-4 text-gray-500 text-sm">No children linked</p>
                ) : (
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200 bg-gray-50">
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Photo</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Student</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Balance</th>
                        <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700">Status</th>
                        <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employee.linked_students.map((link) => (
                        <tr key={link.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3">
                            {link.student_photo ? (
                              <Image
                                src={link.student_photo}
                                alt={link.student_name}
                                width={40}
                                height={40}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-full bg-school-primary-purple flex items-center justify-center text-white font-semibold text-sm">
                                {link.student_name.split(' ').map(n => n[0]).join('')}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div
                              onClick={() => router.push(`/school/students/${link.student}`)}
                              className="cursor-pointer"
                            >
                              <p className="font-medium text-gray-900 text-sm hover:text-school-primary-purple">
                                {link.student_name}
                              </p>
                              <p className="text-xs text-gray-600 capitalize">{link.relationship}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <p className="text-xs text-gray-600">Balance</p>
                            <p className="font-medium text-gray-900 text-sm">
                              {financeSettings?.currency_symbol || ''}{(link.account_balance || 0).toLocaleString()}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col gap-1">
                              {link.is_emergency_contact && (
                                <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded w-fit">
                                  Emergency
                                </span>
                              )}
                              {link.is_notifiable && (
                                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded w-fit">
                                  Notifiable
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleUnlinkStudent(link.id, link.student_name);
                              }}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              <X className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Documents Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Documents</h3>
                <Button variant="outline" size="sm" className="bg-white">
                  <Upload className="w-4 h-4 mr-1" />
                  Upload Document
                </Button>
              </div>
              <div className="p-3">
                <p className="text-center py-2 text-gray-500 text-sm">No record</p>
              </div>
            </div>
          </div>

          {/* Right Column - 1/3 width */}
          <div className="space-y-6">
            {/* Update and Actions Buttons */}
            <div className="grid grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={() => setShowEditModal(true)}
              >
                <SquarePen className="w-4 h-4 mr-2" />
                Update
              </Button>
              <div className="relative">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    const dropdown = document.getElementById('actions-dropdown');
                    if (dropdown) dropdown.classList.toggle('hidden');
                  }}
                >
                  Actions
                </Button>
                <div
                  id="actions-dropdown"
                  className="hidden absolute top-full mt-2 w-56 bg-white border border-gray-200 rounded-lg shadow-lg z-10"
                >
                  <div className="p-2">
                    <button
                      onClick={() => {
                        setShowPhotoModal(true);
                        document.getElementById('actions-dropdown')?.classList.add('hidden');
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Upload className="w-4 h-4" />
                      <span className="text-sm font-medium">Change Photo</span>
                    </button>
                    <button
                      onClick={() => {
                        document.getElementById('actions-dropdown')?.classList.add('hidden');
                        fetchAvailableStudents();
                        setShowLinkStudentModal(true);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Users className="w-4 h-4" />
                      <span className="text-sm font-medium">Link Student</span>
                    </button>
                    <button
                      onClick={() => {
                        document.getElementById('actions-dropdown')?.classList.add('hidden');
                        fetchRoles();
                        setShowAssignRoleModal(true);
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Shield className="w-4 h-4" />
                      <span className="text-sm font-medium">Assign Role</span>
                    </button>
                    <button
                      onClick={() => {
                        document.getElementById('actions-dropdown')?.classList.add('hidden');
                        handleSendLoginMail();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <FileText className="w-4 h-4" />
                      <span className="text-sm font-medium">Send Login Mail</span>
                    </button>
                    <button
                      onClick={() => router.push('/school/people/employees')}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                    >
                      <Users className="w-4 h-4" />
                      <span className="text-sm font-medium">All Staff</span>
                    </button>
                    <button
                      onClick={() => {
                        document.getElementById('actions-dropdown')?.classList.add('hidden');
                        handleDelete();
                      }}
                      className="w-full flex items-center gap-3 px-4 py-2 text-left text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <X className="w-4 h-4" />
                      <span className="text-sm font-medium">Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Staff Menu */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Staff Menu</h3>
              </div>
              <div className="p-3">
                <div className="space-y-1">
                  <button
                    onClick={() => router.push(`/school/people/employees/${employeeId}/subjects`)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span className="text-sm font-medium">Staff Subjects</span>
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                    <User className="w-4 h-4" />
                    <span className="text-sm font-medium">Staff Profile</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Activity Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Activity</h3>
              </div>
              <div className="p-4">
                <div className="space-y-3 text-sm">
                  <div>
                    <p className="text-gray-600">Created</p>
                    <p className="font-medium text-gray-900">
                      {new Date(employee.created_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                  <div>
                    <p className="text-gray-600">Last Updated</p>
                    <p className="font-medium text-gray-900">
                      {new Date(employee.updated_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Upload Photo Modal */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !uploadingPhoto && setShowPhotoModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Upload Profile Photo</h2>
              <button
                type="button"
                onClick={() => setShowPhotoModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
                disabled={uploadingPhoto}
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <div className="p-6">
              <div className="mb-4">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoSelect}
                  className="hidden"
                  id="photo-input"
                />
                <label
                  htmlFor="photo-input"
                  className="block w-full px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg text-center cursor-pointer hover:border-school-primary-purple transition-colors"
                >
                  <Upload className="w-8 h-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm text-gray-600">
                    {selectedPhoto ? selectedPhoto.name : 'Click to select photo'}
                  </p>
                </label>
              </div>

              {photoPreview && (
                <div className="mt-4">
                  <p className="text-sm text-gray-600 mb-2">Preview:</p>
                  <div className="relative w-32 h-32 mx-auto">
                    <Image
                      src={photoPreview}
                      alt="Preview"
                      fill
                      className="rounded-full object-cover"
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <Button variant="outline" onClick={() => setShowPhotoModal(false)} disabled={uploadingPhoto}>
                Cancel
              </Button>
              <Button
                onClick={handlePhotoUpload}
                disabled={uploadingPhoto || !selectedPhoto}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                {uploadingPhoto ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  'Upload'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Link Student Modal */}
      {showLinkStudentModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !linkingStudent && setShowLinkStudentModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Link Student</h2>
              <button
                type="button"
                onClick={() => setShowLinkStudentModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
                disabled={linkingStudent}
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[60vh] overflow-y-auto">
              {/* Search Students */}
              <div>
                <Label htmlFor="student-search">Search Student</Label>
                <div className="relative mt-1">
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
                  className="w-full mt-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                    checked={isEmergencyContact}
                    onChange={(e) => setIsEmergencyContact(e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm text-gray-700">Emergency Contact</span>
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isNotifiable}
                    onChange={(e) => setIsNotifiable(e.target.checked)}
                    className="rounded border-gray-300"
                  />
                  <span className="text-sm text-gray-700">Notifiable</span>
                </label>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowLinkStudentModal(false);
                  setSelectedStudent('');
                  setStudentSearch('');
                  setRelationship('guardian');
                  setIsPrimaryContact(false);
                  setCanPickup(true);
                  setIsEmergencyContact(false);
                  setIsNotifiable(true);
                }}
                disabled={linkingStudent}
              >
                Cancel
              </Button>
              <Button
                onClick={handleLinkStudent}
                disabled={linkingStudent || !selectedStudent}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                {linkingStudent ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Linking...
                  </>
                ) : (
                  'Link Student'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Role Modal */}
      {showAssignRoleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAssignRoleModal(false)}></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            {/* Yellow Header */}
            <div className="px-6 py-3 flex items-center justify-between" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-base font-semibold text-gray-900">Assign Role</h2>
              <button
                onClick={() => setShowAssignRoleModal(false)}
                className="text-gray-800 hover:text-gray-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6 space-y-4">
              <div>
                <Label className="text-sm font-medium text-gray-700 mb-2 block">
                  Select Role
                </Label>
                <select
                  value={selectedRole}
                  onChange={(e) => setSelectedRole(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-school-primary-navy"
                >
                  <option value="">-- Select a role --</option>
                  {roles.map((role: any) => (
                    <option key={role.id} value={role.id}>
                      {role.name}
                    </option>
                  ))}
                </select>
              </div>

              {employee?.roles && employee.roles.length > 0 && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-xs text-gray-600">Current Roles:</p>
                  <p className="text-sm font-medium text-gray-900">
                    {employee.roles.map(r => r.role_name).join(', ')}
                  </p>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <Button
                variant="outline"
                onClick={() => {
                  setShowAssignRoleModal(false);
                  setSelectedRole('');
                }}
                disabled={assigningRole}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAssignRole}
                disabled={assigningRole || !selectedRole}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                {assigningRole ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Assigning...
                  </>
                ) : (
                  'Assign Role'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Modal */}
      {showEditModal && employee && (
        <EditStaffModal
          employeeId={employee.id}
          onClose={() => setShowEditModal(false)}
          onSuccess={() => {
            setShowEditModal(false);
            fetchEmployee();
          }}
        />
      )}
    </A4Container>
  );
}
