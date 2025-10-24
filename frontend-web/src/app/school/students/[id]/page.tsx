'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  ArrowLeft, Edit, User, DollarSign, Calendar, BookOpen,
  AlertTriangle, Users, Plus, Link as LinkIcon, Unlink, Trash2,
	X, Mail, Phone
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { Label } from '@/components/ui/label';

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
  parents: any[];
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

type TabType = 'overview' | 'statement' | 'absence' | 'discipline' | 'assessments' | 'classrooms';

export default function StudentDetailPage() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;

  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
	const [employeeParents, setEmployeeParents] = useState<EmployeeParent[]>([]);

  useEffect(() => {
    fetchStudent();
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

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // TODO: Implement photo upload to Cloudflare R2
    toast.info('Photo upload will be implemented with file storage');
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
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading student...</p>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Student not found</p>
        <Button onClick={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </div>
    );
  }

  const tabs = [
    { id: 'overview' as TabType, label: 'Overview', icon: User },
    { id: 'statement' as TabType, label: 'Statement', icon: DollarSign },
    { id: 'absence' as TabType, label: 'Absence', icon: Calendar },
    { id: 'discipline' as TabType, label: 'Discipline', icon: AlertTriangle },
    { id: 'assessments' as TabType, label: 'Assessments', icon: BookOpen },
    { id: 'classrooms' as TabType, label: 'Classrooms', icon: Users },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.push('/school/students')}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Students
        </Button>

        <div className="flex items-start justify-between">
          <div className="flex items-start gap-6">
            {/* Profile Picture */}
            <div className="relative group">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold cursor-pointer">
                {student.profile_picture ? (
                  <img
                    src={student.profile_picture}
                    alt={student.full_name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span>{student.first_name[0]}{student.last_name[0]}</span>
                )}
              </div>
              <label
                htmlFor="photo-upload"
                className="absolute inset-0 bg-black bg-opacity-50 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <User className="w-6 h-6 text-white" />
              </label>
              <input
                id="photo-upload"
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </div>

            {/* Student Info */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{student.full_name}</h1>
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                <span>Admission: {student.admission_number}</span>
                <span>•</span>
                <span className="capitalize">{student.gender}</span>
                <span>•</span>
                <span>{student.classroom_name || 'No classroom'}</span>
              </div>
              <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(student.status)}`}>
                {student.status}
              </span>
            </div>
          </div>

          <Button
            variant="outline"
            onClick={() => router.push(`/school/students/${studentId}/edit`)}
          >
            <Edit className="w-4 h-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <DollarSign className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600">Account Balance</p>
              <p className={`text-lg font-bold ${student.account_balance < 0 ? 'text-red-600' : 'text-green-600'}`}>
                KES {Math.abs(student.account_balance).toLocaleString()}
              </p>
              {student.account_balance < 0 && (
                <p className="text-xs text-red-600">Owes</p>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-100 rounded-lg">
              <Calendar className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600">Attendance</p>
              <p className="text-lg font-bold text-gray-900">-</p>
              <p className="text-xs text-gray-500">Coming soon</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <BookOpen className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600">Assessments</p>
              <p className="text-lg font-bold text-gray-900">-</p>
              <p className="text-xs text-gray-500">Coming soon</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-gray-200">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-red-100 rounded-lg">
              <AlertTriangle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <p className="text-xs text-gray-600">Discipline</p>
              <p className="text-lg font-bold text-gray-900">-</p>
              <p className="text-xs text-gray-500">Coming soon</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {/* Tab Headers */}
        <div className="border-b border-gray-200">
          <div className="flex overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-6 py-4 text-sm font-medium whitespace-nowrap flex items-center gap-2 border-b-2 transition-colors ${
                    activeTab === tab.id
                      ? 'border-blue-600 text-blue-600'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'overview' && (
            <OverviewTab 
              student={student} 
              employeeParents={employeeParents}
              onRefresh={fetchStudent} 
            />
          )}
          {activeTab === 'statement' && <StatementTab studentId={studentId} />}
          {activeTab === 'absence' && <AbsenceTab studentId={studentId} />}
          {activeTab === 'discipline' && <DisciplineTab studentId={studentId} />}
          {activeTab === 'assessments' && <AssessmentsTab studentId={studentId} />}
          {activeTab === 'classrooms' && <ClassroomsTab studentId={studentId} />}
        </div>
      </div>
    </div>
  );
}

// ===== TAB COMPONENTS =====
function OverviewTab({ 
  student, 
  employeeParents,
  onRefresh 
}: { 
  student: Student; 
  employeeParents: EmployeeParent[];
  onRefresh: () => void;
}) {
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [parents, setParents] = useState<any[]>([]);
  const [linkedParents, setLinkedParents] = useState<any[]>([]);
  const [loadingParents, setLoadingParents] = useState(false);
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;

  useEffect(() => {
    fetchLinkedParents();
  }, [student.id]);

  const fetchLinkedParents = async () => {
    try {
      const data = await api.get<{ parents: any[] }>(
        `/api/school/parents/students/${student.id}/parents`
      );
      setLinkedParents(data.parents);
    } catch (error) {
      console.error('Failed to load parents');
    }
  };

  const fetchAvailableParents = async () => {
    setLoadingParents(true);
    try {
      const data = await api.get<{ parents: any[] }>('/api/school/parents');
      setParents(data.parents);
    } catch (error) {
      toast.error('Failed to load parents');
    } finally {
      setLoadingParents(false);
    }
  };

  const handleLinkParent = async (parentId: number, relationship: string) => {
    try {
      await api.post(`/api/school/parents/students/${student.id}/parents/link`, {
        parent_id: parentId,
        relationship,
      });
      toast.success('Parent linked successfully');
      setShowLinkModal(false);
      fetchLinkedParents();
      onRefresh();
    } catch (error: any) {
      toast.error(error.message || 'Failed to link parent');
    }
  };

  const handleUnlinkParent = async (linkId: number) => {
    if (!confirm('Are you sure you want to unlink this parent?')) return;

    try {
      await api.delete(`/api/school/parents/students/${student.id}/parents/${linkId}/unlink`);
      toast.success('Parent unlinked successfully');
      fetchLinkedParents();
      onRefresh();
    } catch (error) {
      toast.error('Failed to unlink parent');
    }
  };

  const handleUnlinkEmployeeParent = async (linkId: number, name: string) => {
    if (!confirm(`Unlink ${name} from this student?`)) return;

    try {
      await api.delete(`/api/school/students/${studentId}/unlink-employee/${linkId}`);
      toast.success('Employee unlinked successfully');
      onRefresh();
    } catch (error: any) {
      toast.error(error.message || 'Failed to unlink employee');
    }
  };

  return (
    <div className="space-y-8">
      {/* Student Details */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Student Information</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <p className="text-sm text-gray-600 mb-1">Full Name</p>
            <p className="text-base font-medium text-gray-900">{student.full_name}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Gender</p>
            <p className="text-base font-medium text-gray-900 capitalize">{student.gender}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Date of Birth</p>
            <p className="text-base font-medium text-gray-900">
              {new Date(student.date_of_birth).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Religion</p>
            <p className="text-base font-medium text-gray-900 capitalize">
              {student.religion || '-'}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Birth Certificate</p>
            <p className="text-base font-medium text-gray-900">
              {student.birth_certificate_number || '-'}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Country</p>
            <p className="text-base font-medium text-gray-900">{student.country}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Admission Number</p>
            <p className="text-base font-medium text-gray-900">{student.admission_number}</p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Admission Date</p>
            <p className="text-base font-medium text-gray-900">
              {new Date(student.admission_date).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
              })}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Current Classroom</p>
            <p className="text-base font-medium text-gray-900">
              {student.classroom_name || 'Not assigned'}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Mode of Learning</p>
            <p className="text-base font-medium text-gray-900 capitalize">
              {student.mode_of_learning}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Unique Personal ID</p>
            <p className="text-base font-medium text-gray-900">
              {student.unique_personal_id || '-'}
            </p>
          </div>

          <div>
            <p className="text-sm text-gray-600 mb-1">Status</p>
            <p className="text-base font-medium text-gray-900 capitalize">{student.status}</p>
          </div>
        </div>
      </div>

      {/* Health Concerns */}
      {student.health_concerns && (
        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Health Concerns</h3>
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-sm text-gray-800">{student.health_concerns}</p>
          </div>
        </div>
      )}

      {/* Notes */}
      {student.note && (
        <div className="pt-6 border-t border-gray-200">
          <h3 className="text-lg font-bold text-gray-900 mb-3">Notes</h3>
          <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
            <p className="text-sm text-gray-800">{student.note}</p>
          </div>
        </div>
      )}

      {/* Parents Section */}
      <div className="pt-6 border-t border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">
            Parents / Guardians ({(linkedParents?.length || 0) + (employeeParents?.length || 0)})
          </h3>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/school/parents/create')}
            >
              <Plus className="w-4 h-4 mr-2" />
              Add New Parent
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                fetchAvailableParents();
                setShowLinkModal(true);
              }}
            >
              <LinkIcon className="w-4 h-4 mr-2" />
              Link Existing
            </Button>
          </div>
        </div>

        {(linkedParents && linkedParents.length > 0) || (employeeParents && employeeParents.length > 0) ? (
          <div className="space-y-3">
            {/* Employee Parents (Staff who are parents) */}
            {employeeParents && employeeParents.map((link) => (
              <div
                key={`emp-${link.id}`}
                className="flex items-center justify-between p-4 bg-purple-50 rounded-lg border border-purple-200"
              >
                <div className="flex items-center gap-3">
                  {link.photo ? (
                    <img
                      src={link.photo}
                      alt={link.full_name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-indigo-600 flex items-center justify-center text-white font-semibold">
                      {link.full_name.split(' ').map((n: string) => n[0]).join('')}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-gray-900">{link.full_name}</p>
                      <span className="px-2 py-0.5 bg-purple-100 text-purple-700 rounded text-xs font-medium">
                        Staff
                      </span>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-700 rounded text-xs font-medium capitalize">
                        {link.relationship}
                      </span>
                      {link.is_primary_contact && (
                        <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded text-xs font-medium">
                          Primary
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-gray-600 mt-1">
                      <span>Employee: {link.employee_number}</span>
                      {link.phone && (
                        <>
                          <span>•</span>
                          <span>{link.phone}</span>
                        </>
                      )}
                    </div>
                    {link.can_pickup && (
                      <p className="text-xs text-green-600 mt-1">✓ Authorized to pick up</p>
                    )}
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-700"
                  onClick={() => handleUnlinkEmployeeParent(link.id, link.full_name)}
                >
                  <Unlink className="w-4 h-4" />
                </Button>
              </div>
            ))}

            {/* Regular Parents */}
            {linkedParents && linkedParents.map((link: any) => (
              <div
                key={`parent-${link.id}`}
                className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-green-500 to-teal-600 flex items-center justify-center text-white font-semibold">
                    {link.parent_name.split(' ').map((n: string) => n[0]).join('')}
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{link.parent_name}</p>
                    <div className="flex items-center gap-3 text-sm text-gray-600">
                      <span className="capitalize">{link.relationship}</span>
                      {link.parent_phone && (
                        <>
                          <span>•</span>
                          <span>{link.parent_phone}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-700"
                  onClick={() => handleUnlinkParent(link.id)}
                >
                  <Unlink className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
            <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600 mb-4">No parents linked yet</p>
            <div className="flex gap-2 justify-center">
              <Button
                variant="outline"
                size="sm"
                onClick={() => router.push('/school/parents/create')}
              >
                <Plus className="w-4 h-4 mr-2" />
                Add New Parent
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  fetchAvailableParents();
                  setShowLinkModal(true);
                }}
              >
                <LinkIcon className="w-4 h-4 mr-2" />
                Link Existing Parent
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Link Parent Modal */}
      {showLinkModal && (
        <LinkParentModal
          parents={parents}
          loading={loadingParents}
          onLink={handleLinkParent}
          onClose={() => setShowLinkModal(false)}
        />
      )}
    </div>
  );
}

// Link Parent Modal Component
function LinkParentModal({
  parents,
  loading,
  onLink,
  onClose,
}: {
  parents: any[];
  loading: boolean;
  onLink: (parentId: number, relationship: string) => void;
  onClose: () => void;
}) {
  const [selectedParent, setSelectedParent] = useState('');
  const [relationship, setRelationship] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedParent && relationship) {
      onLink(parseInt(selectedParent), relationship);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl max-w-md w-full p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900">Link Existing Parent</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="parent">Select Parent *</Label>
            <select
              id="parent"
              value={selectedParent}
              onChange={(e) => setSelectedParent(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              disabled={loading}
            >
              <option value="">Choose parent...</option>
              {parents.map((parent) => (
                <option key={parent.id} value={parent.id}>
                  {parent.full_name} ({parent.phone_number})
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="relationship">Relationship *</Label>
            <select
              id="relationship"
              value={relationship}
              onChange={(e) => setRelationship(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="">Select relationship...</option>
              <option value="father">Father</option>
              <option value="mother">Mother</option>
              <option value="guardian">Guardian</option>
              <option value="other">Other</option>
            </select>
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || !selectedParent || !relationship}
              className="bg-school-primary-blue hover:bg-school-primary-violet"
            >
              Link Parent
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Placeholder Tab Components
function StatementTab({ studentId }: { studentId: string }) {
  return (
    <div className="text-center py-12 text-gray-500">
      <DollarSign className="w-16 h-16 mx-auto mb-4 text-gray-300" />
      <p className="text-lg font-medium mb-2">Financial Statement</p>
      <p className="text-sm">This feature will be available in the finance module</p>
    </div>
  );
}

function AbsenceTab({ studentId }: { studentId: string }) {
  const [attendance, setAttendance] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAttendance();
  }, [studentId]);

  const fetchAttendance = async () => {
    try {
      const data = await api.get<any>(`/api/school/attendance/students/${studentId}/history`);
      setAttendance(data);
    } catch (error) {
      console.error('Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12">
        <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-600">Loading attendance...</p>
      </div>
    );
  }

  if (!attendance) {
    return (
      <div className="text-center py-12">
        <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">No Attendance Records</h3>
        <p className="text-gray-600">No attendance data available for this student.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="text-center p-4 bg-gray-50 rounded-lg">
          <p className="text-3xl font-bold text-gray-900">{attendance.statistics.total_days}</p>
          <p className="text-sm text-gray-600 mt-1">Total Days</p>
        </div>
        <div className="text-center p-4 bg-green-50 rounded-lg">
          <p className="text-3xl font-bold text-green-600">{attendance.statistics.present_days}</p>
          <p className="text-sm text-green-600 mt-1">Present</p>
        </div>
        <div className="text-center p-4 bg-red-50 rounded-lg">
          <p className="text-3xl font-bold text-red-600">{attendance.statistics.absent_days}</p>
          <p className="text-sm text-red-600 mt-1">Absent</p>
        </div>
        <div className="text-center p-4 bg-yellow-50 rounded-lg">
          <p className="text-3xl font-bold text-yellow-600">{attendance.statistics.late_days}</p>
          <p className="text-sm text-yellow-600 mt-1">Late</p>
        </div>
        <div className="text-center p-4 bg-blue-50 rounded-lg">
          <p className="text-3xl font-bold text-blue-600">{attendance.statistics.attendance_rate}%</p>
          <p className="text-sm text-blue-600 mt-1">Rate</p>
        </div>
      </div>

      {/* Attendance Rate Progress */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-medium text-gray-700">Overall Attendance Rate</span>
          <span className="text-sm font-bold text-gray-900">{attendance.statistics.attendance_rate}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-3">
          <div
            className={`h-3 rounded-full ${
              attendance.statistics.attendance_rate >= 90
                ? 'bg-green-500'
                : attendance.statistics.attendance_rate >= 75
                ? 'bg-yellow-500'
                : 'bg-red-500'
            }`}
            style={{ width: `${attendance.statistics.attendance_rate}%` }}
          />
        </div>
      </div>

      {/* Recent Records */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-6 border-b border-gray-200">
          <h3 className="text-lg font-bold text-gray-900">Recent Attendance (Last 30 Days)</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Classroom
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Remarks
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {attendance.records.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-gray-500">
                    No attendance records yet
                  </td>
                </tr>
              ) : (
                attendance.records.map((record: any) => (
                  <tr key={record.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {new Date(record.session.date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {record.session.classroom.name}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium capitalize ${
                          record.status === 'present'
                            ? 'bg-green-100 text-green-700'
                            : record.status === 'absent'
                            ? 'bg-red-100 text-red-700'
                            : record.status === 'late'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {record.remarks || '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function DisciplineTab({ studentId }: { studentId: string }) {
  return (
    <div className="text-center py-12">
      <AlertTriangle className="w-16 h-16 text-gray-300 mx-auto mb-4" />
      <h3 className="text-xl font-bold text-gray-900 mb-2">Discipline Records</h3>
      <p className="text-gray-600 mb-6">
        Student discipline records will be available once the Discipline module is implemented.
      </p>
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-md mx-auto">
        <p className="text-sm text-blue-800">
          <strong>Coming Soon:</strong> Record incidents, track behavior, assign consequences, and monitor student conduct.
        </p>
      </div>
    </div>
  );
}

function AssessmentsTab({ studentId }: { studentId: string }) {
  return (
    <div className="text-center py-12">
      <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
      <h3 className="text-xl font-bold text-gray-900 mb-2">Academic Assessments</h3>
      <p className="text-gray-600 mb-6">
        Student assessment records will be available once the Assessments module is implemented.
      </p>
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-md mx-auto">
        <p className="text-sm text-blue-800">
          <strong>Coming Soon:</strong> View exam scores, continuous assessments, report cards, and academic performance trends.
        </p>
      </div>
    </div>
  );
}

function ClassroomsTab({ studentId }: { studentId: string }) {
  return (
    <div className="text-center py-12">
      <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
      <h3 className="text-xl font-bold text-gray-900 mb-2">Classroom History</h3>
      <p className="text-gray-600 mb-6">
        Student classroom history will track all past and current classroom assignments.
      </p>
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 max-w-md mx-auto">
        <p className="text-sm text-blue-800">
          <strong>Coming Soon:</strong> View complete classroom history including promotions, transfers, and academic year assignments.
        </p>
      </div>
    </div>
  );
}