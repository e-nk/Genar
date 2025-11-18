'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import {
  ArrowLeft, Wallet, FileText, NotebookPen, User, Plus, Link as LinkIcon,
  Upload, X, ExternalLink, UserCircle, CalendarDays, BookOpen, Shield,
  File, Trash2, Eye, SquarePen, Receipt, Bookmark
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import SearchableMultiSelect from '@/components/SearchableMultiSelect';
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

interface EmployeeParent {
  id: number;
  employee_id: number;
  employee_number: string;
  full_name: string;
  email: string;
  phone: string;
  photo: string | null;
  relationship: string;
  is_primary_contact: boolean;
  can_pickup: boolean;
  type: 'employee';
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

  const [student, setStudent] = useState<Student | null>(null);
  const [employeeParents, setEmployeeParents] = useState<EmployeeParent[]>([]);
  const [loading, setLoading] = useState(true);
  const [financeSettings, setFinanceSettings] = useState<FinanceSettings | null>(null);

  // Subjects state
  const [studentSubjects, setStudentSubjects] = useState<Subject[]>([]);
  const [availableSubjects, setAvailableSubjects] = useState<Subject[]>([]);
  const [showSubjectsModal, setShowSubjectsModal] = useState(false);
  const [subjectAction, setSubjectAction] = useState<'add' | 'remove'>('add');
  const [selectedSubjects, setSelectedSubjects] = useState<number[]>([]);
  const [processingSubjects, setProcessingSubjects] = useState(false);

  useEffect(() => {
    fetchStudent();
    fetchFinanceSettings();
    fetchStudentSubjects();
  }, [studentId]);

  const fetchStudent = async () => {
    try {
      const data = await api.get<{
        student: Student;
        employee_parents: EmployeeParent[];
      }>(`/api/school/students/${studentId}`);
      setStudent(data.student);
      setEmployeeParents(data.employee_parents || []);
    } catch (error) {
      toast.error('Failed to load student');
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
                  <Button variant="outline" size="sm" className="bg-white">
                    <Plus className="w-4 h-4 mr-1" />
                    Add Parent
                  </Button>
                  <Button variant="outline" size="sm" className="bg-white">
                    <LinkIcon className="w-4 h-4 mr-1" />
                    Link Parent
                  </Button>
                </div>
              </div>
              <div className={employeeParents.length === 0 ? "p-3" : "p-5"}>
                {employeeParents.length === 0 ? (
                  <p className="text-center py-2 text-gray-500 text-sm">No record</p>
                ) : (
                  <div className="space-y-3">
                    {employeeParents.map((parent) => (
                      <div
                        key={parent.id}
                        className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200"
                      >
                        {parent.photo ? (
                          <Image
                            src={parent.photo}
                            alt={parent.full_name}
                            width={40}
                            height={40}
                            className="w-10 h-10 rounded-full object-cover"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-purple-500 flex items-center justify-center text-white font-semibold text-sm">
                            {parent.full_name.split(' ').map(n => n[0]).join('')}
                          </div>
                        )}
                        <div className="flex-1">
                          <p className="font-medium text-gray-900 text-sm">{parent.full_name}</p>
                          <p className="text-xs text-gray-600 capitalize">{parent.relationship} • {parent.phone}</p>
                        </div>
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
    </A4Container>
  );
}
