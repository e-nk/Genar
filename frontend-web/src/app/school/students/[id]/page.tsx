'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import {
  ArrowLeft, Wallet, FileText, NotebookPen, User, Plus, Link as LinkIcon,
  Upload, X, ExternalLink, UserCircle, CalendarDays, BookOpen, Shield,
  File, Trash2, Eye, SquarePen, Receipt, Bookmark, GitBranch, Loader2
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import SearchableMultiSelect from '@/components/SearchableMultiSelect';
import UpdateStudentModal from '@/components/school/UpdateStudentModal';
import AddParentModal from '@/components/school/AddParentModal';
import LinkParentModal from '@/components/school/LinkParentModal';
import { useConfirm } from '@/components/ui/confirm-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface Student {
  id: number;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  gender: string;
  religion: string;
  date_of_birth: string;
  birth_certificate_number: string;
  country: string;
  admission_number: string;
  current_class: number | null;
  classroom_name: string | null;
  admission_date: string;
  mode_of_learning: string;
  unique_personal_id: string;
  status: string;
  health_concerns: string;
  note: string;
  profile_picture: string | null;
  account_balance: number;
  branch_name: string;
}

interface StudentParent {
  id: number;
  parent: number;
  parent_name: string;
  parent_phone: string;
  parent_email: string;
  parent_status: string;
  parent_gender: string;
  relationship: string;
  is_emergency_contact: boolean;
  is_notifiable: boolean;
  created_at: string;
}

interface FinanceSettings {
  currency_code: string;
  currency_symbol: string;
}

interface Subject {
  id: number;
  name: string;
  code: string;
  abbreviation: string;
  classroom_id?: number;
  classroom_name?: string;
  is_compulsory?: boolean;
  assigned_date?: string;
}

export default function StudentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;
  const confirm = useConfirm();

  const [student, setStudent] = useState<Student | null>(null);
  const [studentParents, setStudentParents] = useState<StudentParent[]>([]);
  const [loading, setLoading] = useState(true);
  const [financeSettings, setFinanceSettings] = useState<FinanceSettings | null>(null);
  const [showActionsDropdown, setShowActionsDropdown] = useState(false);

  // Parent modals
  const [showAddParentModal, setShowAddParentModal] = useState(false);
  const [showLinkParentModal, setShowLinkParentModal] = useState(false);

  // Subjects state
  const [studentSubjects, setStudentSubjects] = useState<Subject[]>([]);
  const [availableSubjects, setAvailableSubjects] = useState<Subject[]>([]);
  const [showSubjectsModal, setShowSubjectsModal] = useState(false);
  const [subjectAction, setSubjectAction] = useState<'add' | 'remove'>('add');
  const [selectedSubjects, setSelectedSubjects] = useState<number[]>([]);
  const [processingSubjects, setProcessingSubjects] = useState(false);

  // Photo upload state
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Update modal state
  const [showUpdateModal, setShowUpdateModal] = useState(false);
  const [classrooms, setClassrooms] = useState<{ id: number; name: string }[]>([]);

  // Cross-branch assign state
  const [showCrossBranchModal, setShowCrossBranchModal] = useState(false);
  const [branches, setBranches] = useState<{ id: number; name: string }[]>([]);
  const [targetBranch, setTargetBranch] = useState<number | null>(null);
  const [assigningBranch, setAssigningBranch] = useState(false);

  useEffect(() => {
    fetchStudent();
    fetchFinanceSettings();
    fetchStudentSubjects();
    fetchStudentParents();
  }, [studentId]);

  // Refetch when page becomes visible (handles browser tab switching and navigation back)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchStudent();
        fetchStudentSubjects();
        fetchStudentParents();
      }
    };

    const handleFocus = () => {
      fetchStudent();
      fetchStudentSubjects();
      fetchStudentParents();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, [studentId]);

  const fetchStudent = async () => {
    try {
      const data = await api.get<{ student: Student }>(`/api/school/students/${studentId}`);
      setStudent(data.student);
    } catch (error) {
      toast.error('Failed to load student');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudentParents = async () => {
    try {
      const data = await api.get<{ parents: StudentParent[] }>(
        `/api/school/parents/students/${studentId}/parents/`
      );
      setStudentParents(data.parents || []);
    } catch (error) {
      console.error('Failed to load parents');
    }
  };

  const handleUnlinkParent = async (linkId: number, parentName: string) => {
    const confirmed = await confirm({
      title: 'Unlink Parent',
      message: `Are you sure you want to unlink ${parentName} from this student?`,
      confirmText: 'Unlink',
      variant: 'warning',
    });

    if (!confirmed) return;

    try {
      await api.delete(`/api/school/parents/students/${studentId}/parents/${linkId}/unlink/`);
      toast.success('Parent unlinked successfully');
      fetchStudentParents();
    } catch (error: any) {
      toast.error(error.message || 'Failed to unlink parent');
    }
  };

  const handleDeleteStudent = async () => {
    const confirmed = await confirm({
      title: 'Delete Student',
      message: `Are you sure you want to delete ${student?.full_name}? This action cannot be undone.`,
      confirmText: 'Delete',
      variant: 'danger',
    });

    if (!confirmed) return;

    try {
      await api.delete(`/api/school/students/${studentId}`);
      toast.success('Student deleted successfully');
      router.push('/school/students');
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete student');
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

  const fetchStudentSubjects = async () => {
    try {
      const data = await api.get<{ subjects: Subject[] }>(`/api/school/students/${studentId}/subjects`);
      setStudentSubjects(data.subjects);
    } catch (error) {
      console.error('Failed to load student subjects');
    }
  };

  const fetchAvailableSubjects = async () => {
    try {
      if (!student?.current_class) {
        toast.error('Student must be assigned to a classroom first');
        return;
      }

      // Get the classroom details to find the curriculum
      const classroomData = await api.get<{
        id: number;
        curriculum: number;
        curriculum_name: string;
      }>(`/api/school/academics/classrooms/${student.current_class}`);

      // Fetch subjects for that curriculum
      const subjectsData = await api.get<{ subjects: Subject[] }>(
        `/api/school/academics/curricula/${classroomData.curriculum}/subjects`
      );

      setAvailableSubjects(subjectsData.subjects);
    } catch (error) {
      toast.error('Failed to load available subjects');
    }
  };

  const handleManageSubjectsClick = async () => {
    await fetchAvailableSubjects();
    setShowSubjectsModal(true);
  };

  const handleSubjectsAction = async () => {
    if (selectedSubjects.length === 0) {
      toast.error('Please select at least one subject');
      return;
    }

    setProcessingSubjects(true);

    try {
      const endpoint = subjectAction === 'add'
        ? `/api/school/students/${studentId}/subjects/add`
        : `/api/school/students/${studentId}/subjects/remove`;

      await api.post(endpoint, {
        subject_ids: selectedSubjects
      });

      toast.success(`${subjectAction === 'add' ? 'Added' : 'Removed'} subjects successfully`);
      setShowSubjectsModal(false);
      setSelectedSubjects([]);
      setSubjectAction('add');

      // Refresh student subjects
      fetchStudentSubjects();
    } catch (error: any) {
      toast.error(error.message || `Failed to ${subjectAction} subjects`);
    } finally {
      setProcessingSubjects(false);
    }
  };

  const handlePhotoUpload = async (file: File) => {
    setUploadingPhoto(true);

    try {
      // Upload photo to R2
      const formData = new FormData();
      formData.append('photo', file);
      formData.append('entity_type', 'students');

      const photoResponse = await api.upload<{ photo_url: string }>(
        '/api/school/students/upload-photo',
        formData
      );

      // Update student with new photo URL
      await api.patch(`/api/school/students/${studentId}`, {
        profile_picture: photoResponse.photo_url
      });

      toast.success('Photo updated successfully');
      setShowPhotoModal(false);

      // Refresh student data
      fetchStudent();
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const fetchBranches = async () => {
    try {
      const data = await api.get<{ branches: { id: number; name: string }[] }>('/api/school/branches');
      setBranches(data.branches || []);
    } catch (error) {
      console.error('Failed to load branches');
    }
  };

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classes: { id: number; name: string }[] }>('/api/school/academics/classrooms');
      setClassrooms(data.classes || []);
    } catch (error) {
      console.error('Failed to load classrooms');
    }
  };

  const handleUpdateClick = async () => {
    await fetchClassrooms();
    setShowUpdateModal(true);
  };

  const handleCrossBranchAssignClick = async () => {
    await fetchBranches();
    setShowCrossBranchModal(true);
  };

  const handleCrossBranchAssign = async () => {
    if (!targetBranch) {
      toast.error('Please select a target branch');
      return;
    }

    setAssigningBranch(true);
    try {
      await api.post('/api/school/students/cross-branch-assign', {
        student_ids: [Number(studentId)],
        target_branch: targetBranch,
      });

      toast.success('Student assigned to new branch successfully');
      setShowCrossBranchModal(false);
      setTargetBranch(null);

      // Refresh student data
      fetchStudent();
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign student to new branch');
    } finally {
      setAssigningBranch(false);
    }
  };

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

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading student...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  if (!student) {
    return (
      <A4Container>
        <div className="text-center py-12">
          <p className="text-gray-600">Student not found</p>
          <Button onClick={() => router.back()} className="mt-4">
            Go Back
          </Button>
        </div>
      </A4Container>
    );
  }

  const currencySymbol = financeSettings?.currency_symbol || 'KSh';

  return (
    <A4Container>
      <div className="space-y-6">
        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column - 2/3 width */}
          <div className="lg:col-span-2 space-y-6">
            {/* Top Section: Photo, Name, Status, Discipline */}
            <div className="flex items-start gap-6">
              {/* Profile Photo */}
              <div className="flex-shrink-0">
                <div
                  onClick={() => setShowPhotoModal(true)}
                  className="relative cursor-pointer group"
                  title={student.profile_picture ? 'Change photo' : 'Set photo'}
                >
                  {student.profile_picture ? (
                    <Image
                      src={student.profile_picture}
                      alt={student.full_name}
                      width={120}
                      height={120}
                      className="w-30 h-30 rounded-full object-cover border-4 border-white shadow-lg"
                    />
                  ) : (
                    <div className="w-30 h-30 rounded-full bg-school-primary-navy flex items-center justify-center text-white font-bold text-3xl shadow-lg">
                      {student.first_name[0]}{student.last_name[0]}
                    </div>
                  )}
                  {/* Overlay on hover */}
                  <div className="absolute inset-0 rounded-full bg-black/0 group-hover:bg-black/50 transition-all flex items-center justify-center pointer-events-none">
                    <Upload className="w-8 h-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </div>
              </div>

              {/* Name, Admission, Status, Discipline */}
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">{student.full_name}</h1>
                <div className="flex items-center gap-3 mb-2">
                  <p className="text-sm font-medium text-gray-700">{student.admission_number}</p>
                  <span className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${getStatusColor(student.status)}`}>
                    {student.status}
                  </span>
                </div>
                <p className="text-sm text-gray-600">
                  <Shield className="w-4 h-4 inline mr-1" />
                  <span className="font-medium">Discipline:</span> 100 points remaining
                </p>
              </div>
            </div>

            {/* Account Balance & Assessments Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Account Balance Card */}
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="bg-[#D0E76A] px-4 py-3">
                  <h3 className="text-sm font-semibold text-gray-900">Account Balance</h3>
                </div>
                <div className="p-5">
                  <div className="flex items-start gap-4 mb-4">
                    <Wallet className="w-12 h-12 text-gray-700 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Account Balance</p>
                      <p className={`text-2xl font-bold ${
                        student.account_balance < 0 ? 'text-red-600' : 'text-green-600'
                      }`}>
                        {Math.abs(student.account_balance).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} {financeSettings?.currency_code || 'KSH'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/statement`)}
                    className="text-sm text-blue-600 hover:text-blue-700 hover:underline font-medium"
                  >
                    View statement
                  </button>
                </div>
              </div>

              {/* Assessments Card */}
              <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
                <div className="bg-[#D0E76A] px-4 py-3">
                  <h3 className="text-sm font-semibold text-gray-900">Latest Assessment</h3>
                </div>
                <div className="p-5">
                  <div className="flex items-start gap-4 mb-4">
                    <NotebookPen className="w-12 h-12 text-gray-700 flex-shrink-0" />
                    <div>
                      <p className="text-xs text-gray-600 mb-1">Mean Grade</p>
                      <p className="text-2xl font-bold text-gray-400">
                        None
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/assessments`)}
                    className="text-sm text-blue-600 hover:text-blue-700 hover:underline font-medium"
                  >
                    View assessment reports
                  </button>
                </div>
              </div>
            </div>

            {/* Student Details Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Student Details</h3>
              </div>
              <div className="p-5">
                <div className="grid grid-cols-3 gap-x-6 gap-y-4 text-sm">
                <div>
                  <p className="text-gray-600 mb-1">Gender</p>
                  <p className="font-medium text-gray-900 capitalize">{student.gender}</p>
                </div>
                <div>
                  <p className="text-gray-600 mb-1">Birth Certificate Number</p>
                  <p className="font-medium text-gray-900">{student.birth_certificate_number || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-600 mb-1">Country</p>
                  <p className="font-medium text-gray-900">{student.country}</p>
                </div>
                <div>
                  <p className="text-gray-600 mb-1">Religion</p>
                  <p className="font-medium text-gray-900 capitalize">{student.religion || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-600 mb-1">Admission Date</p>
                  <p className="font-medium text-gray-900">
                    {new Date(student.admission_date).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <p className="text-gray-600 mb-1">Branch</p>
                  <p className="font-medium text-gray-900">{student.branch_name || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-600 mb-1">Mode of Learning</p>
                  <p className="font-medium text-gray-900 capitalize">{student.mode_of_learning}</p>
                </div>
                <div>
                  <p className="text-gray-600 mb-1">Classroom</p>
                  <p className="font-medium text-gray-900">{student.classroom_name || 'Not assigned'}</p>
                </div>
                <div>
                  <p className="text-gray-600 mb-1">UPI</p>
                  <p className="font-medium text-gray-900">{student.unique_personal_id || '-'}</p>
                </div>
                <div>
                  <p className="text-gray-600 mb-1">Date of Birth</p>
                  <p className="font-medium text-gray-900">
                    {new Date(student.date_of_birth).toLocaleDateString()}
                  </p>
                </div>
                  {student.health_concerns && (
                    <div className="col-span-3">
                      <p className="text-gray-600 mb-1">Health Concerns</p>
                      <p className="font-medium text-gray-900">{student.health_concerns}</p>
                    </div>
                  )}
                  {student.note && (
                    <div className="col-span-3">
                      <p className="text-gray-600 mb-1">Notes</p>
                      <p className="font-medium text-gray-900">{student.note}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Parents Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Parents / Guardians</h3>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-white"
                    onClick={() => setShowAddParentModal(true)}
                  >
                    <Plus className="w-4 h-4 mr-1" />
                    Add Parent
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="bg-white"
                    onClick={() => setShowLinkParentModal(true)}
                  >
                    <LinkIcon className="w-4 h-4 mr-1" />
                    Link Parent
                  </Button>
                </div>
              </div>
              <div className={studentParents.length === 0 ? "p-3" : "p-5"}>
                {studentParents.length === 0 ? (
                  <p className="text-center py-2 text-gray-500 text-sm">No record</p>
                ) : (
                  <div className="space-y-3">
                    {studentParents.map((link) => (
                      <div
                        key={link.id}
                        className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors group"
                      >
                        <div
                          onClick={() => router.push(`/school/parents/${link.parent}`)}
                          className="flex items-center gap-3 flex-1 min-w-0 cursor-pointer"
                        >
                          <div className="w-10 h-10 rounded-full bg-purple-500 flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
                            {link.parent_name.split(' ').map(n => n[0]).join('')}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <p className="font-medium text-gray-900 text-sm group-hover:text-school-primary-purple">
                                {link.parent_name}
                              </p>
                              {link.is_emergency_contact && (
                                <span className="text-xs bg-red-100 text-red-700 px-2 py-0.5 rounded">
                                  Emergency
                                </span>
                              )}
                              {link.is_notifiable && (
                                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                                  Notifiable
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-600 capitalize">
                              {link.relationship} • {link.parent_phone}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUnlinkParent(link.id, link.parent_name);
                          }}
                          className="text-red-600 hover:text-red-700 hover:bg-red-50 flex-shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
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
                onClick={handleUpdateClick}
                variant="outline"
              >
                <SquarePen className="w-4 h-4 mr-2" />
                Update
              </Button>
              <div className="relative">
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setShowActionsDropdown(!showActionsDropdown)}
                >
                  Actions
                </Button>
                {showActionsDropdown && (
                  <>
                    {/* Click outside overlay */}
                    <div
                      className="fixed inset-0 z-10"
                      onClick={() => setShowActionsDropdown(false)}
                    />
                    <div className="absolute top-full mt-2 w-48 bg-white border border-gray-200 rounded-lg shadow-lg z-20">
                      <div className="p-2">
                        <button
                          onClick={() => {
                            setShowPhotoModal(true);
                            setShowActionsDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
                        >
                          <Upload className="w-4 h-4" />
                          Change Photo
                        </button>
                        <button
                          onClick={() => {
                            setShowAddParentModal(true);
                            setShowActionsDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          Add Parent
                        </button>
                        <button
                          onClick={() => {
                            setShowLinkParentModal(true);
                            setShowActionsDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
                        >
                          <LinkIcon className="w-4 h-4" />
                          Link Parent
                        </button>
                        <button
                          onClick={() => {
                            handleCrossBranchAssignClick();
                            setShowActionsDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
                        >
                          <GitBranch className="w-4 h-4" />
                          Assign Across Branch
                        </button>
                        <button
                          onClick={() => {
                            router.push('/school/students');
                            setShowActionsDropdown(false);
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-lg flex items-center gap-2"
                        >
                          <User className="w-4 h-4" />
                          All Students
                        </button>
                        <div className="border-t border-gray-200 my-1" />
                        <button
                          onClick={() => {
                            setShowActionsDropdown(false);
                            handleDeleteStudent();
                          }}
                          className="w-full text-left px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-2"
                        >
                          <Trash2 className="w-4 h-4" />
                          Delete Student
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Student Menu Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Student Menu</h3>
              </div>
              <div className="p-3">
                <div className="space-y-1">
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/statement`)}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm text-gray-700 hover:text-gray-900 flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    Student Statement
                  </button>
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/absence`)}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm text-gray-700 hover:text-gray-900 flex items-center gap-2"
                  >
                    <CalendarDays className="w-4 h-4" />
                    Student Absence
                  </button>
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/discipline`)}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm text-gray-700 hover:text-gray-900 flex items-center gap-2"
                  >
                    <Shield className="w-4 h-4" />
                    Student Discipline
                  </button>
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/assessments`)}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm text-gray-700 hover:text-gray-900 flex items-center gap-2"
                  >
                    <NotebookPen className="w-4 h-4" />
                    Student Assessments
                  </button>
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/classrooms`)}
                    className="w-full text-left px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors text-sm text-gray-700 hover:text-gray-900 flex items-center gap-2"
                  >
                    <BookOpen className="w-4 h-4" />
                    Student Classrooms
                  </button>
                </div>
              </div>
            </div>

            {/* Optional Fee Items Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Optional Fee Items</h3>
              </div>
              <div className="p-3">
                <p className="text-center py-2 text-gray-500 text-sm mb-2">No record</p>
                <Button variant="outline" size="sm" className="w-full">
                  <SquarePen className="w-4 h-4 mr-2" />
                  Manage optional fee items
                </Button>
              </div>
            </div>

            {/* Waivers Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Waivers</h3>
              </div>
              <div className="p-3">
                <p className="text-center py-2 text-gray-500 text-sm mb-2">No record</p>
                <Button variant="outline" size="sm" className="w-full">
                  <SquarePen className="w-4 h-4 mr-2" />
                  Manage waivers
                </Button>
              </div>
            </div>

            {/* Subscriptions Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Subscriptions</h3>
              </div>
              <div className="p-3">
                <p className="text-center py-2 text-gray-500 text-sm">No record</p>
              </div>
            </div>

            {/* Subjects Selected Card */}
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Subjects Selected</h3>
              </div>
              <div className={studentSubjects.length === 0 ? "p-3" : "p-4"}>
                {studentSubjects.length === 0 ? (
                  <>
                    <p className="text-center py-2 text-gray-500 text-sm mb-2">No record</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={handleManageSubjectsClick}
                    >
                      <SquarePen className="w-4 h-4 mr-2" />
                      Manage subjects
                    </Button>
                  </>
                ) : (
                  <>
                    <div className="mb-3">
                      <p className="text-sm text-gray-700 leading-relaxed">
                        {studentSubjects.map((subject, index) => (
                          <span key={subject.id} className="inline-flex items-center mr-1">
                            <Bookmark className="w-3 h-3 mr-1 text-gray-600" />
                            <span className="font-medium">{subject.code}</span>
                            <span className="mx-1">-</span>
                            <span>{subject.name}</span>
                            {index < studentSubjects.length - 1 && <span className="mr-1">,</span>}
                          </span>
                        ))}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={handleManageSubjectsClick}
                    >
                      <SquarePen className="w-4 h-4 mr-2" />
                      Manage subjects
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Manage Subjects Modal */}
      {showSubjectsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowSubjectsModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-xl overflow-hidden flex flex-col" style={{ maxHeight: '90vh' }}>
            {/* Header */}
            <div
              className="px-5 py-4 flex items-center justify-between flex-shrink-0"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-lg font-semibold text-gray-900">Manage Subjects</h2>
              <button
                type="button"
                onClick={() => setShowSubjectsModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6 space-y-4" style={{ minHeight: '350px' }}>
              {/* Action Selector */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Action <span className="text-red-500">*</span>
                </label>
                <Select
                  value={subjectAction}
                  onValueChange={(value: 'add' | 'remove') => {
                    setSubjectAction(value);
                    setSelectedSubjects([]);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select action" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="add">Add Subjects</SelectItem>
                    <SelectItem value="remove">Remove Subjects</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Subjects Multi-Select */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Subjects <span className="text-red-500">*</span>
                </label>
                <SearchableMultiSelect
                  options={
                    subjectAction === 'add'
                      ? availableSubjects.map(s => ({
                          value: s.id,
                          label: `${s.name} (${s.code})`
                        }))
                      : studentSubjects.map(s => ({
                          value: s.id,
                          label: `${s.name} (${s.code})`
                        }))
                  }
                  value={selectedSubjects}
                  onChange={(values) => setSelectedSubjects(values as number[])}
                  placeholder="Search and select subjects..."
                />
                {subjectAction === 'add' && (
                  <p className="text-xs text-gray-500 mt-2">
                    Select subjects to add to this student
                  </p>
                )}
                {subjectAction === 'remove' && (
                  <p className="text-xs text-gray-500 mt-2">
                    Select subjects to remove from this student
                  </p>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowSubjectsModal(false)}
                className="px-5 py-2.5 text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                disabled={processingSubjects}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubjectsAction}
                disabled={processingSubjects || selectedSubjects.length === 0}
                className="px-5 py-2.5 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {processingSubjects ? 'Processing...' : `${subjectAction === 'add' ? 'Add' : 'Remove'} Subjects`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cross-Branch Assign Modal */}
      {showCrossBranchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !assigningBranch && setShowCrossBranchModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between" style={{ backgroundColor: '#D0E76A' }}>
              <h2 className="text-lg font-semibold text-gray-900">Assign Across Branch</h2>
              <button
                type="button"
                onClick={() => setShowCrossBranchModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
                disabled={assigningBranch}
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            <div className="p-6">
              <div>
                <Label className="mb-2">
                  Target Branch <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={targetBranch?.toString() || ''}
                  onValueChange={(value) => setTargetBranch(value ? parseInt(value) : null)}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select target branch..." />
                  </SelectTrigger>
                  <SelectContent>
                    {branches.map((branch) => (
                      <SelectItem key={branch.id} value={branch.id.toString()}>
                        {branch.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="px-6 py-4 bg-gray-50 flex items-center justify-end gap-3">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowCrossBranchModal(false)}
                disabled={assigningBranch}
              >
                Cancel
              </Button>
              <Button
                onClick={handleCrossBranchAssign}
                disabled={assigningBranch || !targetBranch}
                className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
              >
                {assigningBranch ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Submit'
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Update Student Modal */}
      {student && (
        <UpdateStudentModal
          isOpen={showUpdateModal}
          onClose={() => setShowUpdateModal(false)}
          student={student}
          classrooms={classrooms}
          onSuccess={fetchStudent}
        />
      )}

      {/* Add Parent Modal */}
      <AddParentModal
        isOpen={showAddParentModal}
        onClose={() => setShowAddParentModal(false)}
        studentId={Number(studentId)}
        onSuccess={fetchStudentParents}
      />

      {/* Link Parent Modal */}
      <LinkParentModal
        isOpen={showLinkParentModal}
        onClose={() => setShowLinkParentModal(false)}
        studentId={Number(studentId)}
        onSuccess={fetchStudentParents}
      />

      {/* Upload Photo Modal */}
      {showPhotoModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !uploadingPhoto && setShowPhotoModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-lg font-semibold text-gray-900">
                {student.profile_picture ? 'Change Photo' : 'Set Photo'}
              </h2>
              <button
                type="button"
                onClick={() => setShowPhotoModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
                disabled={uploadingPhoto}
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select a photo
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      handlePhotoUpload(file);
                    }
                  }}
                  className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-school-primary-navy file:text-white hover:file:bg-opacity-90"
                  disabled={uploadingPhoto}
                />
                <p className="text-xs text-gray-500 mt-2">
                  Supported formats: JPG, PNG, WEBP (max 5MB)
                </p>
              </div>

              {uploadingPhoto && (
                <div className="text-center py-4">
                  <div className="w-8 h-8 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                  <p className="text-sm text-gray-600">Uploading photo...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </A4Container>
  );
}
