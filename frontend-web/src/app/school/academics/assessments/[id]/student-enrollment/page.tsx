'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  Users,
  UserPen,
  X,
  Check,
  AlertTriangle,
  LockKeyhole,
  Unlock,
  ArrowDownWideNarrow,
  Tag,
  Search,
  RefreshCw,
  FileText,
  Trash2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import { useConfirm } from '@/components/ui/confirm-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from '@/components/ui/checkbox';

interface Assessment {
  id: number;
  academic_year_name: string;
  term_name: string;
  level_name: string;
  assessment_type_name: string;
  is_combined: boolean;
  status: string;
  is_closed: boolean;
  show_ranking: boolean;
}

interface EnrolledStudent {
  id: number;
  student: number;
  student_name: string;
  student_admission_number: string;
  classroom: number;
  classroom_name: string;
  subject_count: number;
  mean_score: number | null;
  mean_grade: string;
  status: string;
}

interface Classroom {
  id: number;
  name: string;
  academic_year_name: string;
  curriculum_level_name: string;
  full_name: string;
}

interface Student {
  id: number;
  first_name: string;
  last_name: string;
  admission_number: string;
  full_name: string;
}

export default function StudentEnrollmentPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;
  const confirm = useConfirm();

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [students, setStudents] = useState<EnrolledStudent[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<EnrolledStudent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Modal state
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [classroomStudents, setClassroomStudents] = useState<Student[]>([]);
  const [formData, setFormData] = useState({
    classroom: '',
    action: '',
    all_students: false,
    student_ids: [] as number[],
  });
  const [selectedStudents, setSelectedStudents] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchAssessment();
    fetchStudents();
  }, [assessmentId]);

  useEffect(() => {
    // Filter students based on search term
    if (searchTerm.trim() === '') {
      setFilteredStudents(students);
    } else {
      const filtered = students.filter(student =>
        student.student_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.student_admission_number.toLowerCase().includes(searchTerm.toLowerCase())
      );
      setFilteredStudents(filtered);
    }
  }, [searchTerm, students]);

  useEffect(() => {
    if (formData.classroom) {
      fetchClassroomStudents();
    } else {
      setClassroomStudents([]);
    }
  }, [formData.classroom]);

  const fetchAssessment = async () => {
    try {
      const data = await api.get<Assessment>(`/api/school/academics/assessments/${assessmentId}`);
      setAssessment(data);
    } catch (error) {
      toast.error('Failed to load assessment');
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const data = await api.get<{ students: EnrolledStudent[]; total: number }>(`/api/school/academics/assessments/${assessmentId}/students/`);
      setStudents(data.students || []);
      setFilteredStudents(data.students || []);
    } catch (error) {
      console.error('Failed to load students');
    }
  };

  const fetchClassrooms = async () => {
    try {
      const data = await api.get<{ classrooms: Classroom[] }>(`/api/school/academics/assessments/${assessmentId}/classrooms/`);
      setClassrooms(data.classrooms || []);
    } catch (error) {
      console.error('Failed to load classrooms');
      toast.error('Failed to load classrooms');
    }
  };

  const fetchClassroomStudents = async () => {
    try {
      const data = await api.get<{ students: Student[] }>(`/api/school/academics/classrooms/${formData.classroom}/students/`);
      setClassroomStudents(data.students || []);
    } catch (error) {
      console.error('Failed to load classroom students');
    }
  };

  const handleOpenModal = () => {
    setShowModal(true);
    fetchClassrooms();
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setFormData({
      classroom: '',
      action: '',
      all_students: false,
      student_ids: [],
    });
    setSelectedStudents([]);
    setClassroomStudents([]);
  };

  const handleStudentSelect = (studentId: string) => {
    const id = parseInt(studentId);
    const newSelected = selectedStudents.includes(id)
      ? selectedStudents.filter(sid => sid !== id)
      : [...selectedStudents, id];

    setSelectedStudents(newSelected);
    setFormData(prev => ({
      ...prev,
      student_ids: newSelected,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.action) {
      toast.error('Please select an action');
      return;
    }

    if (!formData.all_students && formData.student_ids.length === 0) {
      toast.error('Please select at least one student or check "All Students in Classroom"');
      return;
    }

    setSubmitting(true);
    try {
      await api.post(`/api/school/academics/assessments/${assessmentId}/students/enroll/`, formData);
      toast.success(formData.action === 'add' ? 'Students enrolled successfully' : 'Students removed successfully');
      handleCloseModal();
      fetchStudents();
    } catch (error: any) {
      toast.error(error.message || 'Failed to process request');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveStudent = async (studentId: number) => {
    const confirmed = await confirm({
      title: 'Remove Student',
      message: 'Are you sure you want to remove this student from the assessment?',
      confirmText: 'Remove',
      variant: 'warning',
    });
    if (!confirmed) return;

    try {
      await api.delete(`/api/school/academics/assessments/${assessmentId}/students/${studentId}/remove/`);
      toast.success('Student removed successfully');
      fetchStudents();
    } catch (error) {
      toast.error('Failed to remove student');
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'complete':
        return 'bg-green-100 text-green-700';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Assessment not found</p>
      </div>
    );
  }

  return (
    <>
      <A4Container>
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Users className="w-6 h-6 text-gray-700" />
              <h1 className="text-2xl font-bold text-gray-900">Student Enrollment</h1>
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold bg-school-primary-navy text-white">
                {students.length}
              </span>
            </div>
            <button
              onClick={handleOpenModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
            >
              <UserPen className="w-4 h-4" />
              Add/Remove Students
            </button>
          </div>

          {/* Assessment Info and Status Pills */}
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-base font-semibold text-gray-900">
              {assessment.academic_year_name} {assessment.level_name} {assessment.term_name} {assessment.is_combined ? 'Combined' : assessment.assessment_type_name}
            </h2>
            {assessment.is_combined && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                <Tag className="w-3 h-3" />
                Combined
              </span>
            )}
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusBadgeColor(assessment.status)}`}>
              {assessment.status === 'complete' ? (
                <Check className="w-3 h-3" />
              ) : (
                <AlertTriangle className="w-3 h-3" />
              )}
              {assessment.status}
            </span>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
              assessment.is_closed ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
            }`}>
              {assessment.is_closed ? (
                <>
                  <LockKeyhole className="w-3 h-3" />
                  Closed
                </>
              ) : (
                <>
                  <Unlock className="w-3 h-3" />
                  Open
                </>
              )}
            </span>
            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${
              assessment.show_ranking ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              <ArrowDownWideNarrow className="w-3 h-3" />
              {assessment.show_ranking ? 'Ranked' : 'Not Ranked'}
            </span>
          </div>

          {/* Search and Refresh */}
          <div className="flex items-center gap-3">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search students..."
                className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
              />
            </div>
            <button
              onClick={fetchStudents}
              className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors text-sm"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh
            </button>
          </div>

          {/* Students Table */}
          {filteredStudents.length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Users className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Students Enrolled</h3>
              <p className="text-gray-600 mb-6">Get started by enrolling students in this assessment</p>
              <button
                onClick={handleOpenModal}
                className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
              >
                <UserPen className="w-4 h-4" />
                Add Students
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Name</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Classroom</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Subjects</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Mean Grade</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Mean Score</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Status</th>
                    <th className="text-right py-2 px-3 text-xs font-bold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredStudents.map((student) => (
                    <tr key={student.id} className="hover:bg-gray-50">
                      <td className="py-2 px-3">
                        <div>
                          <p className="text-xs font-medium text-gray-900">{student.student_name}</p>
                          <p className="text-xs text-gray-500">{student.student_admission_number}</p>
                        </div>
                      </td>
                      <td className="py-2 px-3">
                        <span className="text-xs text-gray-900">{student.classroom_name}</span>
                      </td>
                      <td className="py-2 px-3">
                        <span className="text-xs text-gray-900">{student.subject_count}</span>
                      </td>
                      <td className="py-2 px-3">
                        <span className="text-xs text-gray-900">{student.mean_grade || '-'}</span>
                      </td>
                      <td className="py-2 px-3">
                        <span className="text-xs text-gray-900">{student.mean_score !== null ? student.mean_score.toFixed(2) : '-'}</span>
                      </td>
                      <td className="py-2 px-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusBadgeColor(student.status)}`}>
                          {student.status === 'complete' ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          {student.status}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          onClick={() => router.push(`/school/academics/assessments/${assessmentId}/students/${student.student}`)}
                          className="text-school-primary-navy hover:opacity-80 text-xs font-medium mr-2"
                        >
                          Report
                        </button>
                        <button
                          onClick={() => handleRemoveStudent(student.student)}
                          className="text-red-600 hover:text-red-800 text-xs font-medium"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </A4Container>

      {/* Add/Remove Students Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !submitting && handleCloseModal()}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-6 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Record Details</h2>
              <button
                type="button"
                onClick={() => !submitting && handleCloseModal()}
                disabled={submitting}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col">
              <div className="flex-1 p-6 space-y-4">
                {/* Classroom */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Classroom <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={formData.classroom}
                    onValueChange={(value) => {
                      setFormData({ ...formData, classroom: value, student_ids: [] });
                      setSelectedStudents([]);
                    }}
                  >
                    <SelectTrigger className="w-full h-11">
                      <SelectValue placeholder="Select" />
                    </SelectTrigger>
                    <SelectContent>
                      {classrooms.map((classroom) => (
                        <SelectItem key={classroom.id} value={classroom.id.toString()}>
                          {classroom.full_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Action and All Students Checkbox */}
                <div className="grid grid-cols-2 gap-4">
                  {/* Action */}
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Action <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={formData.action}
                      onValueChange={(value) => setFormData({ ...formData, action: value })}
                    >
                      <SelectTrigger className="w-full h-11">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="add">Add</SelectItem>
                        <SelectItem value="remove">Remove</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* All Students Checkbox */}
                  <div className="flex items-end">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <Checkbox
                        checked={formData.all_students}
                        onCheckedChange={(checked) => {
                          setFormData({ ...formData, all_students: checked as boolean, student_ids: [] });
                          setSelectedStudents([]);
                        }}
                      />
                      <span className="text-sm text-gray-900">All Students in Classroom</span>
                    </label>
                  </div>
                </div>

                {/* Students Selection */}
                {formData.classroom && !formData.all_students && (
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Students <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value=""
                      onValueChange={handleStudentSelect}
                    >
                      <SelectTrigger className="w-full h-11">
                        <SelectValue placeholder={selectedStudents.length > 0 ? `${selectedStudents.length} student(s) selected` : "Select students"} />
                      </SelectTrigger>
                      <SelectContent>
                        {classroomStudents.length === 0 ? (
                          <div className="p-4 text-sm text-gray-500 text-center">
                            No students found in this classroom
                          </div>
                        ) : (
                          classroomStudents.map((student) => (
                            <SelectItem
                              key={student.id}
                              value={student.id.toString()}
                              className="flex items-center gap-2"
                            >
                              <div className="flex items-center gap-2">
                                <Checkbox
                                  checked={selectedStudents.includes(student.id)}
                                  onCheckedChange={() => {}}
                                  className="pointer-events-none"
                                />
                                <span>{student.full_name}</span>
                                <span className="text-xs text-gray-500">({student.admission_number})</span>
                              </div>
                            </SelectItem>
                          ))
                        )}
                      </SelectContent>
                    </Select>
                    {selectedStudents.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {selectedStudents.map(studentId => {
                          const student = classroomStudents.find(s => s.id === studentId);
                          if (!student) return null;
                          return (
                            <div
                              key={studentId}
                              className="inline-flex items-center gap-1 px-2 py-1 bg-school-primary-navy/10 text-school-primary-navy rounded text-xs"
                            >
                              <span>{student.full_name}</span>
                              <button
                                type="button"
                                onClick={() => handleStudentSelect(studentId.toString())}
                                className="hover:bg-school-primary-navy/20 rounded-full p-0.5"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  disabled={submitting}
                  className="px-4 py-2 text-sm text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  {submitting ? 'Processing...' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
