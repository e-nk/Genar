'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Image from 'next/image';
import {
  Plus, X, Eye, Trash2, Users, ArrowLeft
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import SearchableSelect from '@/components/SearchableSelect';
import { useConfirm } from '@/components/ui/confirm-dialog';
import {
  CalendarDays,
  FileText,
  NotebookPen,
  BookOpen,
  Shield,
} from 'lucide-react';

interface Student {
  id: number;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  admission_number: string;
  profile_picture: string | null;
  current_class: number | null;
  classroom_name: string | null;
}

interface Classroom {
  id: number;
  name: string;
  curriculum_name: string;
  student_count: number;
}

interface StudentClassroom {
  id: number;
  classroom_id: number;
  classroom_name: string;
  student_count: number;
  assigned_date: string;
}

export default function StudentClassroomsPage() {
  const router = useRouter();
  const params = useParams();
  const studentId = params.id as string;
  const confirm = useConfirm();

  const [student, setStudent] = useState<Student | null>(null);
  const [studentClassrooms, setStudentClassrooms] = useState<StudentClassroom[]>([]);
  const [availableClassrooms, setAvailableClassrooms] = useState<Classroom[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedClassroom, setSelectedClassroom] = useState<number | null>(null);
  const [assigning, setAssigning] = useState(false);

  useEffect(() => {
    fetchStudent();
    fetchStudentClassrooms();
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

  const fetchStudentClassrooms = async () => {
    try {
      // Get all classrooms this student has been assigned to
      const data = await api.get<{ classrooms: StudentClassroom[] }>(
        `/api/school/students/${studentId}/classrooms`
      );
      setStudentClassrooms(data.classrooms);
    } catch (error) {
      console.error('Failed to load student classrooms');
    }
  };

  const fetchAvailableClassrooms = async () => {
    try {
      const data = await api.get<{ classes: Classroom[] }>('/api/school/academics/classrooms');
      setAvailableClassrooms(data.classes);
    } catch (error) {
      toast.error('Failed to load classrooms');
    }
  };

  const handleAssignClick = async () => {
    await fetchAvailableClassrooms();
    setShowAssignModal(true);
  };

  const handleAssignClassroom = async () => {
    if (!selectedClassroom) {
      toast.error('Please select a classroom');
      return;
    }

    setAssigning(true);

    try {
      await api.post('/api/school/students/allocate-classroom', {
        student_ids: [Number(studentId)],
        classroom: selectedClassroom
      });

      toast.success('Student assigned to classroom successfully');
      setShowAssignModal(false);
      setSelectedClassroom(null);

      // Refresh data
      fetchStudent();
      fetchStudentClassrooms();
    } catch (error: any) {
      toast.error(error.message || 'Failed to assign classroom');
    } finally {
      setAssigning(false);
    }
  };

  const handleRemoveClassroom = async (classroomId: number) => {
    const confirmed = await confirm({
      title: 'Remove from Classroom',
      message: 'Are you sure you want to remove this student from the classroom?',
      confirmText: 'Remove',
      variant: 'warning',
    });

    if (!confirmed) return;

    try {
      // Update student to remove from classroom if it's their current class
      if (student?.current_class === classroomId) {
        await api.patch(`/api/school/students/${studentId}`, {
          current_class: null
        });
      }

      toast.success('Student removed from classroom');

      // Refresh data
      fetchStudent();
      fetchStudentClassrooms();
    } catch (error: any) {
      toast.error(error.message || 'Failed to remove student from classroom');
    }
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center py-12">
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

  return (
    <A4Container>
      <div className="space-y-6">
        {/* Back Button */}
        <div className="flex justify-end">
          <Button
            onClick={() => router.push(`/school/students/${studentId}`)}
            variant="outline"
            size="sm"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Profile
          </Button>
        </div>

        {/* Student Profile Header */}
        <div className="flex items-center gap-4">
          {student.profile_picture ? (
            <Image
              src={student.profile_picture}
              alt={student.full_name}
              width={80}
              height={80}
              className="w-20 h-20 rounded-full object-cover border-4 border-white shadow-lg"
            />
          ) : (
            <div className="w-20 h-20 rounded-full bg-school-primary-navy flex items-center justify-center text-white font-bold text-2xl shadow-lg">
              {student.first_name[0]}{student.last_name[0]}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{student.full_name}</h1>
            <p className="text-gray-600 text-sm">{student.admission_number}</p>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Student Classrooms Card - 2/3 width */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-900">Student Classrooms</h3>
                <Button
                  onClick={handleAssignClick}
                  size="sm"
                  className="bg-school-primary-navy hover:bg-opacity-90"
                >
                  <Plus className="w-4 h-4 mr-1" />
                  Assign Classroom
                </Button>
              </div>
              <div className="p-5">
                {studentClassrooms.length === 0 ? (
                  <div className="text-center py-8">
                    <Users className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <p className="text-gray-500 text-sm">Student not assigned to any classroom</p>
                    <Button
                      onClick={handleAssignClick}
                      variant="outline"
                      size="sm"
                      className="mt-4"
                    >
                      <Plus className="w-4 h-4 mr-1" />
                      Assign Classroom
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {studentClassrooms.map((classroom) => (
                      <div
                        key={classroom.id}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <h4 className="font-semibold text-gray-900">{classroom.classroom_name}</h4>
                            {student.current_class === classroom.classroom_id && (
                              <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                                Current
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-gray-600">
                            <Users className="w-4 h-4 inline mr-1" />
                            {classroom.student_count} students
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => router.push(`/school/academics/classrooms/${classroom.classroom_id}`)}
                          >
                            <Eye className="w-4 h-4 mr-1" />
                            View
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleRemoveClassroom(classroom.classroom_id)}
                            className="text-red-600 hover:text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Remove
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Student Menu - 1/3 width */}
          <div>
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Student Menu</h3>
              </div>
              <div className="p-3">
                <div className="space-y-1">
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/statement`)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <FileText className="w-4 h-4" />
                    <span className="text-sm font-medium">Account Statement</span>
                  </button>
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/assessments`)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <NotebookPen className="w-4 h-4" />
                    <span className="text-sm font-medium">Assessments</span>
                  </button>
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/attendance`)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <CalendarDays className="w-4 h-4" />
                    <span className="text-sm font-medium">Attendance</span>
                  </button>
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/classrooms`)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left bg-gray-100 rounded-lg transition-colors"
                  >
                    <BookOpen className="w-4 h-4" />
                    <span className="text-sm font-medium">Classrooms</span>
                  </button>
                  <button
                    onClick={() => router.push(`/school/students/${studentId}/discipline`)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <Shield className="w-4 h-4" />
                    <span className="text-sm font-medium">Discipline</span>
                  </button>
                  <button
                    onClick={() => router.push(`/school/students/${studentId}`)}
                    className="w-full flex items-center gap-3 px-4 py-3 text-left text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <FileText className="w-4 h-4" />
                    <span className="text-sm font-medium">Profile</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Assign Classroom Modal */}
      {showAssignModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !assigning && setShowAssignModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div
              className="px-5 py-4 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-lg font-semibold text-gray-900">Assign Classroom</h2>
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
                disabled={assigning}
              >
                <X className="w-5 h-5 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <div className="mb-4">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Classroom <span className="text-red-500">*</span>
                </label>
                <SearchableSelect
                  options={(availableClassrooms || []).map(c => ({
                    value: c.id,
                    label: `${c.name} (${c.curriculum_name})`
                  }))}
                  value={selectedClassroom}
                  onChange={(value) => setSelectedClassroom(value as number)}
                  placeholder="Search for a classroom..."
                />
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAssignModal(false)}
                className="px-5 py-2.5 text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                disabled={assigning}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAssignClassroom}
                disabled={assigning || !selectedClassroom}
                className="px-5 py-2.5 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {assigning ? 'Assigning...' : 'Assign Classroom'}
              </button>
            </div>
          </div>
        </div>
      )}
    </A4Container>
  );
}
