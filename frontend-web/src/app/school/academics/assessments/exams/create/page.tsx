'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, X, Info } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface Classroom {
  id: number;
  name: string;
  code: string;
  curriculum: number;
  curriculum_name: string;
}

interface Curriculum {
  id: number;
  name: string;
  code: string;
}

interface AssessmentType {
  id: number;
  name: string;
  abbreviation: string;
}

interface GradingPreset {
  id: number;
  name: string;
  status: string;
  best_pick_count: number;
  subject_count: number;
  preset_subjects: PresetSubject[];
}

interface PresetSubject {
  id: number;
  subject: number;
  subject_name: string;
  subject_code: string;
  priority: number;
}

interface Subject {
  id: number;
  name: string;
  code: string;
}

interface Employee {
  id: number;
  full_name: string;
  employee_id: string;
}

interface ExamSubject {
  subject_id: number;
  teacher_id: number;
  max_marks: number;
  pass_mark: number;
}

export default function CreateExamPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form data
  const [classrooms, setClassrooms] = useState<Classroom[]>([]);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [assessmentTypes, setAssessmentTypes] = useState<AssessmentType[]>([]);
  const [gradingPresets, setGradingPresets] = useState<GradingPreset[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Employee[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    classroom: '',
    assessment_type: '',
    grading_preset: '',
    curriculum: '',
    description: '',
    start_date: '',
    end_date: '',
  });

  const [selectedPreset, setSelectedPreset] = useState<GradingPreset | null>(null);
  const [examSubjects, setExamSubjects] = useState<ExamSubject[]>([]);
  const [useAllSubjects, setUseAllSubjects] = useState(true);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (formData.curriculum) {
      fetchCurriculumData(formData.curriculum);
    }
  }, [formData.curriculum]);

  useEffect(() => {
    if (formData.grading_preset) {
      const preset = gradingPresets.find(p => p.id === parseInt(formData.grading_preset));
      setSelectedPreset(preset || null);
      
      // Auto-populate subjects from preset if "use all subjects" is selected
      if (preset && useAllSubjects) {
        const subjectsFromPreset = preset.preset_subjects.map(ps => ({
          subject_id: ps.subject,
          teacher_id: 0,
          max_marks: 100,
          pass_mark: 40,
        }));
        setExamSubjects(subjectsFromPreset);
      }
    }
  }, [formData.grading_preset, useAllSubjects, gradingPresets]);

  const fetchInitialData = async () => {
    try {
      const [classroomsRes, curriculaRes, teachersRes] = await Promise.all([
        api.get<{ classrooms: Classroom[] }>('/api/school/academics/classrooms'),
        api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula'),
        api.get<{ employees: Employee[] }>('/api/school/employees'),
      ]);

      setClassrooms(classroomsRes.classrooms);
      setCurricula(curriculaRes.curricula);
      setTeachers(teachersRes.employees);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const fetchCurriculumData = async (curriculumId: string) => {
			try {
				const [assessmentTypesRes, gradingPresetsRes, subjectsRes] = await Promise.all([
					api.get<{ assessment_types: AssessmentType[] }>(`/api/school/academics/curricula/${curriculumId}/assessment-types`),
					api.get<{ grading_presets: GradingPreset[] }>(`/api/school/academics/curricula/${curriculumId}/grading-presets`),
					api.get<{ subjects: Subject[] }>(`/api/school/academics/curricula/${curriculumId}/subjects`),
				]);

				console.log('📊 Grading Presets Response:', gradingPresetsRes);
				console.log('📊 Number of presets:', gradingPresetsRes.grading_presets?.length);
				console.log('📊 Complete presets:', gradingPresetsRes.grading_presets?.filter(p => p.status === 'complete'));

				setAssessmentTypes(assessmentTypesRes.assessment_types);
				setGradingPresets(gradingPresetsRes.grading_presets.filter(p => p.status === 'complete'));
				setSubjects(subjectsRes.subjects);
				
				// Log what we're actually showing
				console.log('✅ Displaying', gradingPresetsRes.grading_presets.filter(p => p.status === 'complete').length, 'complete presets');
			} catch (error: any) {
				console.error('❌ Error fetching curriculum data:', error);
				toast.error(error.message || 'Failed to load curriculum data');
			}
		};

  const handleClassroomChange = (classroomId: string) => {
    const classroom = classrooms.find(c => c.id === parseInt(classroomId));
    if (classroom) {
      setFormData({
        ...formData,
        classroom: classroomId,
        curriculum: classroom.curriculum.toString(),
      });
    }
  };

  const handleUseAllSubjectsChange = (useAll: boolean) => {
    setUseAllSubjects(useAll);
    
    if (useAll && selectedPreset) {
      // Populate all subjects from preset
      const subjectsFromPreset = selectedPreset.preset_subjects.map(ps => ({
        subject_id: ps.subject,
        teacher_id: 0,
        max_marks: 100,
        pass_mark: 40,
      }));
      setExamSubjects(subjectsFromPreset);
    } else {
      // Clear subjects for manual selection
      setExamSubjects([]);
    }
  };

  const addSubject = () => {
    setExamSubjects([
      ...examSubjects,
      {
        subject_id: 0,
        teacher_id: 0,
        max_marks: 100,
        pass_mark: 40,
      },
    ]);
  };

  const removeSubject = (index: number) => {
    setExamSubjects(examSubjects.filter((_, i) => i !== index));
  };

  const updateSubject = (index: number, field: keyof ExamSubject, value: number) => {
    const updated = [...examSubjects];
    updated[index] = { ...updated[index], [field]: value };
    setExamSubjects(updated);
  };

  const getSubjectName = (subjectId: number) => {
    if (selectedPreset) {
      const presetSubject = selectedPreset.preset_subjects.find(ps => ps.subject === subjectId);
      if (presetSubject) return presetSubject.subject_name;
    }
    const subject = subjects.find(s => s.id === subjectId);
    return subject ? subject.name : '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.grading_preset) {
      toast.error('Please select a grading preset');
      return;
    }

    if (examSubjects.length === 0) {
      toast.error('Please add at least one subject');
      return;
    }

    if (examSubjects.some(s => s.subject_id === 0 || s.teacher_id === 0)) {
      toast.error('Please complete all subject details');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        ...formData,
        subjects: examSubjects,
      };

      const response = await api.post('/api/school/assessments/exams/create', payload);
      toast.success('Exam created successfully');
      router.push(`/school/academics/assessments/exams/${response.exam.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create exam');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back
        </Button>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Create New Exam</h1>
        <p className="text-gray-600">Set up a new examination for your students</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Basic Information</h2>

          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Exam Name *</Label>
              <input
                id="name"
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Grade 6 End of Year Exam 2025"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <Label htmlFor="classroom">Classroom *</Label>
              <select
                id="classroom"
                value={formData.classroom}
                onChange={(e) => handleClassroomChange(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Select classroom...</option>
                {classrooms.map((classroom) => (
                  <option key={classroom.id} value={classroom.id}>
                    {classroom.name} ({classroom.code})
                  </option>
                ))}
              </select>
              {formData.classroom && (
                <p className="text-xs text-gray-500 mt-1">
                  Curriculum: {classrooms.find(c => c.id === parseInt(formData.classroom))?.curriculum_name}
                </p>
              )}
            </div>

            {formData.curriculum && (
              <>
                <div>
                  <Label htmlFor="assessment_type">Assessment Type *</Label>
                  <select
                    id="assessment_type"
                    value={formData.assessment_type}
                    onChange={(e) => setFormData({ ...formData, assessment_type: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select assessment type...</option>
                    {assessmentTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name} ({type.abbreviation})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="grading_preset">Grading Preset *</Label>
                  <select
                    id="grading_preset"
                    value={formData.grading_preset}
                    onChange={(e) => setFormData({ ...formData, grading_preset: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select grading preset...</option>
                    {gradingPresets.map((preset) => (
                      <option key={preset.id} value={preset.id}>
                        {preset.name} ({preset.subject_count} subjects, Best {preset.best_pick_count})
                      </option>
                    ))}
                  </select>
                  {selectedPreset && (
                    <div className="mt-2 p-3 bg-blue-50 rounded-lg">
                      <div className="flex items-start gap-2">
                        <Info className="w-4 h-4 text-blue-600 mt-0.5" />
                        <div className="text-xs text-blue-700">
                          <p className="font-medium mb-1">This preset includes:</p>
                          <p>{selectedPreset.preset_subjects.map(ps => ps.subject_name).join(', ')}</p>
                          <p className="mt-1">Best {selectedPreset.best_pick_count} subject{selectedPreset.best_pick_count > 1 ? 's' : ''} will be used for mean grade calculation.</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            <div>
              <Label htmlFor="description">Description (Optional)</Label>
              <textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="Add any additional information about this exam..."
              />
            </div>
          </div>
        </div>

        {/* Exam Schedule */}
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <h2 className="text-xl font-bold text-gray-900 mb-6">Exam Schedule</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="start_date">Start Date *</Label>
              <input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <Label htmlFor="end_date">End Date *</Label>
              <input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
          </div>
        </div>

        {/* Subject Selection */}
        {formData.grading_preset && selectedPreset && (
          <div className="bg-white rounded-xl p-6 border border-gray-200">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900">Exam Subjects</h2>
              
              <div className="flex items-center gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={useAllSubjects}
                    onChange={() => handleUseAllSubjectsChange(true)}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm text-gray-700">All Subjects</span>
                </label>
                
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={!useAllSubjects}
                    onChange={() => handleUseAllSubjectsChange(false)}
                    className="w-4 h-4 text-blue-600"
                  />
                  <span className="text-sm text-gray-700">Select Specific</span>
                </label>
              </div>
            </div>

            {!useAllSubjects && (
              <div className="mb-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={addSubject}
                  className="text-blue-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add Subject
                </Button>
              </div>
            )}

            {examSubjects.length === 0 ? (
              <div className="text-center py-8 border-2 border-dashed border-gray-300 rounded-lg">
                <p className="text-gray-600 mb-4">No subjects selected</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={addSubject}
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add First Subject
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {examSubjects.map((examSubject, index) => (
                  <div key={index} className="p-4 border border-gray-200 rounded-lg">
                    <div className="flex items-start gap-4">
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <Label>Subject *</Label>
                          {useAllSubjects ? (
                            <div className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-gray-700">
                              {getSubjectName(examSubject.subject_id)}
                            </div>
                          ) : (
                            <select
                              value={examSubject.subject_id}
                              onChange={(e) => updateSubject(index, 'subject_id', parseInt(e.target.value))}
                              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                              required
                            >
                              <option value={0}>Select subject...</option>
                              {selectedPreset.preset_subjects.map((ps) => (
                                <option key={ps.subject} value={ps.subject}>
                                  {ps.subject_name} ({ps.subject_code})
                                </option>
                              ))}
                            </select>
                          )}
                        </div>

                        <div>
                          <Label>Teacher *</Label>
                          <select
                            value={examSubject.teacher_id}
                            onChange={(e) => updateSubject(index, 'teacher_id', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          >
                            <option value={0}>Select teacher...</option>
                            {teachers.map((teacher) => (
                              <option key={teacher.id} value={teacher.id}>
                                {teacher.full_name} ({teacher.employee_id})
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <Label>Max Marks *</Label>
                          <input
                            type="number"
                            value={examSubject.max_marks}
                            onChange={(e) => updateSubject(index, 'max_marks', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          />
                        </div>

                        <div>
                          <Label>Pass Mark *</Label>
                          <input
                            type="number"
                            value={examSubject.pass_mark}
                            onChange={(e) => updateSubject(index, 'pass_mark', parseInt(e.target.value))}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                            required
                          />
                        </div>
                      </div>

                      {!useAllSubjects && (
                        <button
                          type="button"
                          onClick={() => removeSubject(index)}
                          className="mt-7 p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={saving}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving || !formData.grading_preset}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            {saving ? 'Creating...' : 'Create Exam'}
          </Button>
        </div>
      </form>
    </div>
  );
}