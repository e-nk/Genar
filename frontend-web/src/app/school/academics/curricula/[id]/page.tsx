'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { 
  ArrowLeft, 
  BookOpen, 
  Users, 
  Award, 
  BarChart3, 
  FileText,
  Plus,
  Edit,
  Trash2,
  GraduationCap,
  CheckCircle,
  XCircle,
  Hash,
  Code,
  Star,
  AlertTriangle,
  Settings,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

// ===== INTERFACES =====
interface Curriculum {
  id: number;
  name: string;
  code: string;
  branch_name: string;
  session_name: string;
  level_name: string;
  level_starts_from: number;
  level_ends_at: number;
  is_active: boolean;
}

interface CurriculumLevel {
  id: number;
  level_number: number;
  abbreviation: string;
  name: string;
}

interface Subject {
  id: number;
  name: string;
  abbreviation: string;
  code: string;
}

interface Grade {
  id: number;
  name: string;
  abbreviation: string;
  points: number;
}

interface GradingPreset {
  id: number;
  name: string;
  status: string;
  best_pick_count: number;
  subject_count: number;
  preset_subjects: any[];
}

interface AssessmentType {
  id: number;
  name: string;
  abbreviation: string;
  is_featured: boolean;
}

type TabType = 'levels' | 'subjects' | 'grades' | 'presets' | 'assessments';

// ===== MAIN COMPONENT =====
export default function CurriculumDetailPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;

  const [activeTab, setActiveTab] = useState<TabType>('levels');
  const [curriculum, setCurriculum] = useState<Curriculum | null>(null);
  const [levels, setLevels] = useState<CurriculumLevel[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [gradingPresets, setGradingPresets] = useState<GradingPreset[]>([]);
  const [assessmentTypes, setAssessmentTypes] = useState<AssessmentType[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [showLevelForm, setShowLevelForm] = useState(false);
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [showGradeForm, setShowGradeForm] = useState(false);
  const [showPresetForm, setShowPresetForm] = useState(false);
  const [showAssessmentForm, setShowAssessmentForm] = useState(false);

  useEffect(() => {
    fetchCurriculum();
    fetchLevels();
    fetchSubjects();
    fetchGrades();
    fetchGradingPresets();
    fetchAssessmentTypes();
  }, [curriculumId]);

  const fetchCurriculum = async () => {
    try {
      const data = await api.get<Curriculum>(`/api/school/academics/curricula/${curriculumId}`);
      setCurriculum(data);
    } catch (error) {
      toast.error('Failed to load curriculum');
    } finally {
      setLoading(false);
    }
  };

  const fetchLevels = async () => {
    try {
      const data = await api.get<{ levels: CurriculumLevel[] }>(
        `/api/school/academics/curricula/${curriculumId}/levels`
      );
      setLevels(data.levels);
    } catch (error) {
      console.error('Failed to load levels');
    }
  };

  const fetchSubjects = async () => {
    try {
      const data = await api.get<{ subjects: Subject[] }>(
        `/api/school/academics/curricula/${curriculumId}/subjects`
      );
      setSubjects(data.subjects);
    } catch (error) {
      console.error('Failed to load subjects');
    }
  };

  const fetchGrades = async () => {
    try {
      const data = await api.get<{ grades: Grade[] }>(
        `/api/school/academics/curricula/${curriculumId}/grades`
      );
      setGrades(data.grades);
    } catch (error) {
      console.error('Failed to load grades');
    }
  };

  const fetchGradingPresets = async () => {
    try {
      const data = await api.get<{ grading_presets: GradingPreset[] }>(
        `/api/school/academics/curricula/${curriculumId}/grading-presets`
      );
      setGradingPresets(data.grading_presets);
    } catch (error) {
      console.error('Failed to load grading presets');
    }
  };

  const fetchAssessmentTypes = async () => {
    try {
      const data = await api.get<{ assessment_types: AssessmentType[] }>(
        `/api/school/academics/curricula/${curriculumId}/assessment-types`
      );
      setAssessmentTypes(data.assessment_types);
    } catch (error) {
      console.error('Failed to load assessment types');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading curriculum...</p>
        </div>
      </div>
    );
  }

  if (!curriculum) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Curriculum not found</p>
        <Button onClick={() => router.back()} className="mt-4">
          Go Back
        </Button>
      </div>
    );
  }

  const tabs = [
    { id: 'levels' as TabType, label: 'Levels', icon: Users, count: levels.length },
    { id: 'subjects' as TabType, label: 'Subjects', icon: BookOpen, count: subjects.length },
    { id: 'grades' as TabType, label: 'Grades', icon: Award, count: grades.length },
    { id: 'presets' as TabType, label: 'Presets', icon: BarChart3, count: gradingPresets.length },
    { id: 'assessments' as TabType, label: 'Assessments', icon: FileText, count: assessmentTypes.length },
  ];

  return (
    <div className="space-y-6 max-w-[1400px]">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.push('/school/academics/curricula')}
        className="text-gray-700 hover:text-gray-900 px-0"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Curricula
      </Button>

      {/* Lime Green Header - Compact */}
      <div 
        className="rounded-lg border overflow-hidden"
        style={{ borderColor: '#bcd654' }}
      >
        {/* Header Section */}
        <div 
          className="p-5"
          style={{ backgroundColor: '#D0E76A' }}
        >
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <div 
                className="p-3 rounded-lg flex-shrink-0"
                style={{ backgroundColor: '#bcd654' }}
              >
                <GraduationCap className="w-7 h-7 text-gray-800" />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-xl font-bold text-gray-900 truncate">{curriculum.name}</h1>
                <div className="flex items-center gap-3 text-sm text-gray-700 mt-1">
                  <span className="flex items-center gap-1">
                    <Hash className="w-3.5 h-3.5" />
                    {curriculum.code}
                  </span>
                  <span className="text-gray-500">•</span>
                  <span className="capitalize">{curriculum.session_name}</span>
                  <span className="text-gray-500">•</span>
                  <span className="capitalize">
                    {curriculum.level_name} {curriculum.level_starts_from}-{curriculum.level_ends_at}
                  </span>
                </div>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push(`/school/academics/curricula/${curriculumId}/edit`)}
              className="bg-white hover:bg-gray-50 flex-shrink-0"
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit
            </Button>
          </div>
        </div>

        {/* Stats Bar */}
        <div className="grid grid-cols-5 bg-white border-t" style={{ borderColor: '#bcd654' }}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <div
                key={tab.id}
                className="p-3 text-center border-r last:border-r-0 border-gray-200"
              >
                <div className="flex items-center justify-center gap-2 mb-1">
                  <Icon className="w-4 h-4 text-gray-600" />
                  <p className="text-xs font-medium text-gray-600">{tab.label}</p>
                </div>
                <p className="text-lg font-bold text-gray-900">{tab.count}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tab Navigation - Compact */}
      <div className="bg-white rounded-lg border border-gray-200 p-1 inline-flex gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab.id
                  ? 'bg-school-primary-purple text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
              <span className={`text-xs px-1.5 py-0.5 rounded ${
                activeTab === tab.id
                  ? 'bg-white/20 text-white'
                  : 'bg-gray-100 text-gray-600'
              }`}>
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div>
        {activeTab === 'levels' && (
          <LevelsTab
            curriculumId={curriculumId}
            curriculum={curriculum}
            levels={levels}
            onRefresh={fetchLevels}
            showForm={showLevelForm}
            setShowForm={setShowLevelForm}
          />
        )}
        {activeTab === 'subjects' && (
          <SubjectsTab
            curriculumId={curriculumId}
            subjects={subjects}
            onRefresh={fetchSubjects}
            showForm={showSubjectForm}
            setShowForm={setShowSubjectForm}
          />
        )}
        {activeTab === 'grades' && (
          <GradesTab
            curriculumId={curriculumId}
            grades={grades}
            onRefresh={fetchGrades}
            showForm={showGradeForm}
            setShowForm={setShowGradeForm}
          />
        )}
        {activeTab === 'presets' && (
          <PresetsTab
            curriculumId={curriculumId}
            presets={gradingPresets}
            subjects={subjects}
            onRefresh={fetchGradingPresets}
            showForm={showPresetForm}
            setShowForm={setShowPresetForm}
          />
        )}
        {activeTab === 'assessments' && (
          <AssessmentsTab
            curriculumId={curriculumId}
            assessmentTypes={assessmentTypes}
            onRefresh={fetchAssessmentTypes}
            showForm={showAssessmentForm}
            setShowForm={setShowAssessmentForm}
          />
        )}
      </div>
    </div>
  );
}

// ===== LEVELS TAB - LIST FORMAT =====
function LevelsTab({
  curriculumId,
  curriculum,
  levels,
  onRefresh,
  showForm,
  setShowForm,
}: {
  curriculumId: string;
  curriculum: Curriculum;
  levels: CurriculumLevel[];
  onRefresh: () => void;
  showForm: boolean;
  setShowForm: (show: boolean) => void;
}) {
  const [formData, setFormData] = useState({ level_number: 1, abbreviation: '', name: '' });
  const [editingLevel, setEditingLevel] = useState<CurriculumLevel | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [levelToDelete, setLevelToDelete] = useState<CurriculumLevel | null>(null);
  const [deleting, setDeleting] = useState(false);

  const levelOptions = Array.from(
    { length: curriculum.level_ends_at - curriculum.level_starts_from + 1 },
    (_, i) => curriculum.level_starts_from + i
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingLevel) {
        await api.patch(`/api/school/academics/curricula/${curriculumId}/levels/${editingLevel.id}`, formData);
        toast.success('Level updated successfully');
      } else {
        await api.post(`/api/school/academics/curricula/${curriculumId}/levels/create`, formData);
        toast.success('Level added successfully');
      }
      
      setShowForm(false);
      setEditingLevel(null);
      setFormData({ level_number: 1, abbreviation: '', name: '' });
      onRefresh();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save level');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (level: CurriculumLevel) => {
    setEditingLevel(level);
    setFormData({
      level_number: level.level_number,
      abbreviation: level.abbreviation,
      name: level.name,
    });
    setShowForm(true);
  };

  const handleDeleteClick = (level: CurriculumLevel) => {
    setLevelToDelete(level);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!levelToDelete) return;

    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}/levels/${levelToDelete.id}`);
      toast.success('Level deleted successfully');
      setDeleteDialogOpen(false);
      setLevelToDelete(null);
      onRefresh();
    } catch (error) {
      toast.error('Failed to delete level');
    } finally {
      setDeleting(false);
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingLevel(null);
    setFormData({ level_number: 1, abbreviation: '', name: '' });
  };

  return (
    <>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Academic Levels</h3>
            <p className="text-sm text-gray-600">Manage levels within this curriculum</p>
          </div>
          {!showForm && (
            <Button
              onClick={() => setShowForm(true)}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Level
            </Button>
          )}
        </div>

        {/* Add/Edit Form */}
        {showForm && (
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <h4 className="text-base font-semibold text-gray-900 mb-4">
              {editingLevel ? 'Edit Level' : 'Add New Level'}
            </h4>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="level_number" className="text-sm font-medium mb-2 block">
                    Level Number <span className="text-red-500">*</span>
                  </Label>
                  <select
                    id="level_number"
                    value={formData.level_number}
                    onChange={(e) => setFormData({ ...formData, level_number: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                    required
                    disabled={!!editingLevel}
                  >
                    {levelOptions.map(num => (
                      <option key={num} value={num}>
                        {curriculum.level_name.charAt(0).toUpperCase() + curriculum.level_name.slice(1)} {num}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="abbreviation" className="text-sm font-medium mb-2 block">
                    Abbreviation <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="abbreviation"
                    value={formData.abbreviation}
                    onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                    placeholder="e.g., GR1, STD6"
                    required
                    className="focus:ring-school-primary-purple"
                  />
                </div>

                <div>
                  <Label htmlFor="name" className="text-sm font-medium mb-2 block">
                    Name (Optional)
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Grade 1"
                    className="focus:ring-school-primary-purple"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <Button type="button" variant="outline" onClick={cancelForm} size="sm">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  size="sm"
                  className="bg-school-primary-purple hover:bg-school-primary-purple/90"
                >
                  {loading ? 'Saving...' : editingLevel ? 'Update Level' : 'Add Level'}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Levels List/Table */}
        {levels.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-blue-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">No Levels Yet</h4>
            <p className="text-gray-600 mb-6">Add your first academic level to get started</p>
            <Button
              onClick={() => setShowForm(true)}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add First Level
            </Button>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead style={{ backgroundColor: '#D0E76A' }}>
                <tr>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                    Level Number
                  </th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                    Abbreviation
                  </th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                    Name
                  </th>
                  <th className="text-right px-6 py-3 text-sm font-semibold text-gray-900">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {levels.map((level) => (
                  <tr key={level.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div 
                          className="p-2 rounded-lg"
                          style={{ backgroundColor: '#D0E76A' }}
                        >
                          <GraduationCap className="w-4 h-4 text-gray-800" />
                        </div>
                        <span className="text-sm font-medium text-gray-900">
                          {curriculum.level_name.charAt(0).toUpperCase() + curriculum.level_name.slice(1)} {level.level_number}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-semibold text-gray-900">
                        {level.abbreviation}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-600">
                        {level.name || '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(level)}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(level)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              Delete Level?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{levelToDelete?.abbreviation}</strong>? 
              This action cannot be undone and may affect classrooms using this level.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button 
              onClick={handleDeleteConfirm} 
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ===== SUBJECTS TAB - COLORFUL CARDS =====
function SubjectsTab({
  curriculumId,
  subjects,
  onRefresh,
  showForm,
  setShowForm,
}: {
  curriculumId: string;
  subjects: Subject[];
  onRefresh: () => void;
  showForm: boolean;
  setShowForm: (show: boolean) => void;
}) {
  const [formData, setFormData] = useState({ name: '', abbreviation: '', code: '' });
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [subjectToDelete, setSubjectToDelete] = useState<Subject | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Color palette for subjects
  const colors = [
    { bg: 'bg-blue-100', border: 'border-blue-200', icon: 'bg-blue-200', iconText: 'text-blue-700' },
    { bg: 'bg-green-100', border: 'border-green-200', icon: 'bg-green-200', iconText: 'text-green-700' },
    { bg: 'bg-purple-100', border: 'border-purple-200', icon: 'bg-purple-200', iconText: 'text-purple-700' },
    { bg: 'bg-orange-100', border: 'border-orange-200', icon: 'bg-orange-200', iconText: 'text-orange-700' },
    { bg: 'bg-pink-100', border: 'border-pink-200', icon: 'bg-pink-200', iconText: 'text-pink-700' },
    { bg: 'bg-teal-100', border: 'border-teal-200', icon: 'bg-teal-200', iconText: 'text-teal-700' },
    { bg: 'bg-indigo-100', border: 'border-indigo-200', icon: 'bg-indigo-200', iconText: 'text-indigo-700' },
    { bg: 'bg-cyan-100', border: 'border-cyan-200', icon: 'bg-cyan-200', iconText: 'text-cyan-700' },
  ];

  const getColor = (index: number) => colors[index % colors.length];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingSubject) {
        await api.patch(`/api/school/academics/curricula/${curriculumId}/subjects/${editingSubject.id}`, formData);
        toast.success('Subject updated successfully');
      } else {
        await api.post(`/api/school/academics/curricula/${curriculumId}/subjects/create`, formData);
        toast.success('Subject added successfully');
      }
      
      setShowForm(false);
      setEditingSubject(null);
      setFormData({ name: '', abbreviation: '', code: '' });
      onRefresh();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save subject');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (subject: Subject) => {
    setEditingSubject(subject);
    setFormData({
      name: subject.name,
      abbreviation: subject.abbreviation,
      code: subject.code,
    });
    setShowForm(true);
  };

  const handleDeleteClick = (subject: Subject) => {
    setSubjectToDelete(subject);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!subjectToDelete) return;

    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}/subjects/${subjectToDelete.id}`);
      toast.success('Subject deleted successfully');
      setDeleteDialogOpen(false);
      setSubjectToDelete(null);
      onRefresh();
    } catch (error) {
      toast.error('Failed to delete subject');
    } finally {
      setDeleting(false);
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingSubject(null);
    setFormData({ name: '', abbreviation: '', code: '' });
  };

  return (
    <>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Subjects</h3>
            <p className="text-sm text-gray-600">Manage subjects for this curriculum</p>
          </div>
          {!showForm && (
            <Button
              onClick={() => setShowForm(true)}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Subject
            </Button>
          )}
        </div>

        {/* Add/Edit Form */}
        {showForm && (
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <h4 className="text-base font-semibold text-gray-900 mb-4">
              {editingSubject ? 'Edit Subject' : 'Add New Subject'}
            </h4>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="name" className="text-sm font-medium mb-2 block">
                    Subject Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Mathematics"
                    required
                    className="focus:ring-school-primary-purple"
                  />
                </div>

                <div>
                  <Label htmlFor="abbreviation" className="text-sm font-medium mb-2 block">
                    Abbreviation <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="abbreviation"
                    value={formData.abbreviation}
                    onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                    placeholder="e.g., MATH"
                    required
                    className="focus:ring-school-primary-purple"
                  />
                </div>

                <div>
                  <Label htmlFor="code" className="text-sm font-medium mb-2 block">
                    Code <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="code"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                    placeholder="e.g., MTH-001"
                    required
                    className="focus:ring-school-primary-purple"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <Button type="button" variant="outline" onClick={cancelForm} size="sm">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  size="sm"
                  className="bg-school-primary-purple hover:bg-school-primary-purple/90"
                >
                  {loading ? 'Saving...' : editingSubject ? 'Update Subject' : 'Add Subject'}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Subjects Grid - Colorful */}
        {subjects.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <BookOpen className="w-8 h-8 text-green-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">No Subjects Yet</h4>
            <p className="text-gray-600 mb-6">Add your first subject to get started</p>
            <Button
              onClick={() => setShowForm(true)}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add First Subject
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {subjects.map((subject, index) => {
              const color = getColor(index);
              return (
                <div
                  key={subject.id}
                  className={`${color.bg} rounded-lg border ${color.border} p-4 hover:shadow-md transition-all`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className={`p-2 ${color.icon} rounded-lg`}>
                      <BookOpen className={`w-5 h-5 ${color.iconText}`} />
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => handleEdit(subject)}
                        className="p-1.5 text-gray-600 hover:bg-white/50 rounded transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(subject)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <h4 className="text-base font-bold text-gray-900 mb-1">{subject.name}</h4>
                  <div className="flex items-center gap-2 text-xs text-gray-700">
                    <span className="bg-white px-2 py-1 rounded font-medium">{subject.abbreviation}</span>
                    <span className="text-gray-500">•</span>
                    <span>{subject.code}</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              Delete Subject?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{subjectToDelete?.name}</strong>? 
              This action cannot be undone and may affect grading presets and exams.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button 
              onClick={handleDeleteConfirm} 
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
// ===== GRADES TAB - LIST FORMAT =====
function GradesTab({
  curriculumId,
  grades,
  onRefresh,
  showForm,
  setShowForm,
}: {
  curriculumId: string;
  grades: Grade[];
  onRefresh: () => void;
  showForm: boolean;
  setShowForm: (show: boolean) => void;
}) {
  const [formData, setFormData] = useState({ name: '', abbreviation: '', points: 0 });
  const [editingGrade, setEditingGrade] = useState<Grade | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [gradeToDelete, setGradeToDelete] = useState<Grade | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingGrade) {
        await api.patch(`/api/school/academics/curricula/${curriculumId}/grades/${editingGrade.id}`, formData);
        toast.success('Grade updated successfully');
      } else {
        await api.post(`/api/school/academics/curricula/${curriculumId}/grades/create`, formData);
        toast.success('Grade added successfully');
      }
      
      setShowForm(false);
      setEditingGrade(null);
      setFormData({ name: '', abbreviation: '', points: 0 });
      onRefresh();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save grade');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (grade: Grade) => {
    setEditingGrade(grade);
    setFormData({
      name: grade.name,
      abbreviation: grade.abbreviation,
      points: grade.points,
    });
    setShowForm(true);
  };

  const handleDeleteClick = (grade: Grade) => {
    setGradeToDelete(grade);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!gradeToDelete) return;

    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}/grades/${gradeToDelete.id}`);
      toast.success('Grade deleted successfully');
      setDeleteDialogOpen(false);
      setGradeToDelete(null);
      onRefresh();
    } catch (error) {
      toast.error('Failed to delete grade');
    } finally {
      setDeleting(false);
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingGrade(null);
    setFormData({ name: '', abbreviation: '', points: 0 });
  };

  return (
    <>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Grades</h3>
            <p className="text-sm text-gray-600">Define grading scale for this curriculum</p>
          </div>
          {!showForm && (
            <Button
              onClick={() => setShowForm(true)}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Grade
            </Button>
          )}
        </div>

        {/* Add/Edit Form */}
        {showForm && (
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <h4 className="text-base font-semibold text-gray-900 mb-4">
              {editingGrade ? 'Edit Grade' : 'Add New Grade'}
            </h4>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="name" className="text-sm font-medium mb-2 block">
                    Grade Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Excellent"
                    required
                    className="focus:ring-school-primary-purple"
                  />
                </div>

                <div>
                  <Label htmlFor="abbreviation" className="text-sm font-medium mb-2 block">
                    Abbreviation <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="abbreviation"
                    value={formData.abbreviation}
                    onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                    placeholder="e.g., A"
                    required
                    className="focus:ring-school-primary-purple"
                  />
                </div>

                <div>
                  <Label htmlFor="points" className="text-sm font-medium mb-2 block">
                    Points <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="points"
                    type="number"
                    step="0.01"
                    value={formData.points}
                    onChange={(e) => setFormData({ ...formData, points: parseFloat(e.target.value) })}
                    placeholder="e.g., 12"
                    required
                    className="focus:ring-school-primary-purple"
                  />
                </div>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <Button type="button" variant="outline" onClick={cancelForm} size="sm">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  size="sm"
                  className="bg-school-primary-purple hover:bg-school-primary-purple/90"
                >
                  {loading ? 'Saving...' : editingGrade ? 'Update Grade' : 'Add Grade'}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Grades List/Table */}
        {grades.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <Award className="w-8 h-8 text-orange-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">No Grades Yet</h4>
            <p className="text-gray-600 mb-6">Define your grading scale to get started</p>
            <Button
              onClick={() => setShowForm(true)}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add First Grade
            </Button>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead style={{ backgroundColor: '#D0E76A' }}>
                <tr>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                    Grade
                  </th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                    Name
                  </th>
                  <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                    Points
                  </th>
                  <th className="text-right px-6 py-3 text-sm font-semibold text-gray-900">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {grades.map((grade) => (
                  <tr key={grade.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-orange-100 rounded-lg">
                          <Award className="w-4 h-4 text-orange-700" />
                        </div>
                        <span className="text-lg font-bold text-gray-900">
                          {grade.abbreviation}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-gray-900">
                        {grade.name}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm bg-gray-100 px-3 py-1 rounded text-gray-700 font-medium">
                        {grade.points} points
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(grade)}
                          className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteClick(grade)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              Delete Grade?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete grade <strong>{gradeToDelete?.abbreviation} ({gradeToDelete?.name})</strong>? 
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button 
              onClick={handleDeleteConfirm} 
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ===== GRADING PRESETS TAB =====
function PresetsTab({
  curriculumId,
  presets,
  subjects,
  onRefresh,
  showForm,
  setShowForm,
}: {
  curriculumId: string;
  presets: GradingPreset[];
  subjects: Subject[];
  onRefresh: () => void;
  showForm: boolean;
  setShowForm: (show: boolean) => void;
}) {
  const router = useRouter();

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Grading Presets</h3>
          <p className="text-sm text-gray-600">Manage grading configurations for exams</p>
        </div>
        <Button
          onClick={() => router.push(`/school/academics/curricula/${curriculumId}/grading-presets/create`)}
          size="sm"
          className="bg-school-primary-purple hover:bg-school-primary-purple/90"
        >
          <Plus className="w-4 h-4 mr-2" />
          Create Preset
        </Button>
      </div>

      {/* Presets Grid */}
      {presets.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <div className="w-16 h-16 bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-4">
            <BarChart3 className="w-8 h-8 text-purple-600" />
          </div>
          <h4 className="text-lg font-semibold text-gray-900 mb-2">No Grading Presets Yet</h4>
          <p className="text-gray-600 mb-6">Create your first grading preset to configure exam grading</p>
          <Button
            onClick={() => router.push(`/school/academics/curricula/${curriculumId}/grading-presets/create`)}
            size="sm"
            className="bg-school-primary-purple hover:bg-school-primary-purple/90"
          >
            <Plus className="w-4 h-4 mr-2" />
            Create First Preset
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {presets.map((preset) => (
            <div
              key={preset.id}
              className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => router.push(`/school/academics/curricula/${curriculumId}/grading-presets/${preset.id}`)}
            >
              <div className="flex items-start justify-between mb-4">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <BarChart3 className="w-5 h-5 text-purple-700" />
                </div>
                <span className={`text-xs px-2 py-1 rounded ${
                  preset.status === 'complete'
                    ? 'bg-green-100 text-green-700'
                    : preset.status === 'pending'
                    ? 'bg-yellow-100 text-yellow-700'
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  {preset.status === 'complete' && <CheckCircle className="w-3 h-3 inline mr-1" />}
                  {preset.status === 'pending' && <AlertTriangle className="w-3 h-3 inline mr-1" />}
                  {preset.status.charAt(0).toUpperCase() + preset.status.slice(1)}
                </span>
              </div>

              <h4 className="text-base font-bold text-gray-900 mb-3">{preset.name}</h4>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subjects:</span>
                  <span className="font-medium text-gray-900">{preset.subject_count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Best Pick:</span>
                  <span className="font-medium text-gray-900">{preset.best_pick_count}</span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-gray-200">
                <button className="text-sm text-school-primary-purple hover:underline font-medium flex items-center gap-1">
                  Configure
                  <Settings className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
// ===== ASSESSMENT TYPES TAB - COLORFUL CARDS =====
function AssessmentsTab({
  curriculumId,
  assessmentTypes,
  onRefresh,
  showForm,
  setShowForm,
}: {
  curriculumId: string;
  assessmentTypes: AssessmentType[];
  onRefresh: () => void;
  showForm: boolean;
  setShowForm: (show: boolean) => void;
}) {
  const [formData, setFormData] = useState({ name: '', abbreviation: '', is_featured: false });
  const [editingAssessment, setEditingAssessment] = useState<AssessmentType | null>(null);
  const [loading, setLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [assessmentToDelete, setAssessmentToDelete] = useState<AssessmentType | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Color palette for assessments
  const colors = [
    { bg: 'bg-indigo-100', border: 'border-indigo-200', icon: 'bg-indigo-200', iconText: 'text-indigo-700' },
    { bg: 'bg-violet-100', border: 'border-violet-200', icon: 'bg-violet-200', iconText: 'text-violet-700' },
    { bg: 'bg-rose-100', border: 'border-rose-200', icon: 'bg-rose-200', iconText: 'text-rose-700' },
    { bg: 'bg-amber-100', border: 'border-amber-200', icon: 'bg-amber-200', iconText: 'text-amber-700' },
    { bg: 'bg-emerald-100', border: 'border-emerald-200', icon: 'bg-emerald-200', iconText: 'text-emerald-700' },
    { bg: 'bg-sky-100', border: 'border-sky-200', icon: 'bg-sky-200', iconText: 'text-sky-700' },
    { bg: 'bg-fuchsia-100', border: 'border-fuchsia-200', icon: 'bg-fuchsia-200', iconText: 'text-fuchsia-700' },
    { bg: 'bg-lime-100', border: 'border-lime-200', icon: 'bg-lime-200', iconText: 'text-lime-700' },
  ];

  const getColor = (index: number) => colors[index % colors.length];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingAssessment) {
        await api.patch(
          `/api/school/academics/curricula/${curriculumId}/assessment-types/${editingAssessment.id}`,
          formData
        );
        toast.success('Assessment type updated successfully');
      } else {
        await api.post(`/api/school/academics/curricula/${curriculumId}/assessment-types/create`, formData);
        toast.success('Assessment type added successfully');
      }
      
      setShowForm(false);
      setEditingAssessment(null);
      setFormData({ name: '', abbreviation: '', is_featured: false });
      onRefresh();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save assessment type');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (assessment: AssessmentType) => {
    setEditingAssessment(assessment);
    setFormData({
      name: assessment.name,
      abbreviation: assessment.abbreviation,
      is_featured: assessment.is_featured,
    });
    setShowForm(true);
  };

  const handleDeleteClick = (assessment: AssessmentType) => {
    setAssessmentToDelete(assessment);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!assessmentToDelete) return;

    setDeleting(true);
    try {
      await api.delete(
        `/api/school/academics/curricula/${curriculumId}/assessment-types/${assessmentToDelete.id}`
      );
      toast.success('Assessment type deleted successfully');
      setDeleteDialogOpen(false);
      setAssessmentToDelete(null);
      onRefresh();
    } catch (error) {
      toast.error('Failed to delete assessment type');
    } finally {
      setDeleting(false);
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingAssessment(null);
    setFormData({ name: '', abbreviation: '', is_featured: false });
  };

  return (
    <>
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Assessment Types</h3>
            <p className="text-sm text-gray-600">Define types of assessments for this curriculum</p>
          </div>
          {!showForm && (
            <Button
              onClick={() => setShowForm(true)}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Assessment Type
            </Button>
          )}
        </div>

        {/* Add/Edit Form */}
        {showForm && (
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <h4 className="text-base font-semibold text-gray-900 mb-4">
              {editingAssessment ? 'Edit Assessment Type' : 'Add New Assessment Type'}
            </h4>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="name" className="text-sm font-medium mb-2 block">
                    Assessment Name <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., Mid Term Exam"
                    required
                    className="focus:ring-school-primary-purple"
                  />
                </div>

                <div>
                  <Label htmlFor="abbreviation" className="text-sm font-medium mb-2 block">
                    Abbreviation <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="abbreviation"
                    value={formData.abbreviation}
                    onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                    placeholder="e.g., MTE"
                    required
                    className="focus:ring-school-primary-purple"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_featured"
                  checked={formData.is_featured}
                  onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
                  className="w-4 h-4 text-school-primary-purple rounded focus:ring-school-primary-purple"
                />
                <Label htmlFor="is_featured" className="text-sm font-medium cursor-pointer">
                  Featured Assessment (Show prominently)
                </Label>
              </div>

              <div className="flex gap-3 justify-end pt-2">
                <Button type="button" variant="outline" onClick={cancelForm} size="sm">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={loading}
                  size="sm"
                  className="bg-school-primary-purple hover:bg-school-primary-purple/90"
                >
                  {loading ? 'Saving...' : editingAssessment ? 'Update' : 'Add Assessment Type'}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* Assessment Types Grid - Colorful */}
        {assessmentTypes.length === 0 ? (
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-indigo-600" />
            </div>
            <h4 className="text-lg font-semibold text-gray-900 mb-2">No Assessment Types Yet</h4>
            <p className="text-gray-600 mb-6">Define assessment types for exams and evaluations</p>
            <Button
              onClick={() => setShowForm(true)}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add First Assessment Type
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
            {assessmentTypes.map((assessment, index) => {
              const color = getColor(index);
              return (
                <div
                  key={assessment.id}
                  className={`${color.bg} rounded-lg border ${color.border} p-4 hover:shadow-md transition-all`}
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className={`p-2 ${color.icon} rounded-lg`}>
                      <FileText className={`w-5 h-5 ${color.iconText}`} />
                    </div>
                    <div className="flex items-center gap-1">
                      {assessment.is_featured && (
                        <div className="p-1 bg-yellow-100 rounded" title="Featured">
                          <Star className="w-4 h-4 text-yellow-600 fill-yellow-600" />
                        </div>
                      )}
                      <button
                        onClick={() => handleEdit(assessment)}
                        className="p-1.5 text-gray-600 hover:bg-white/50 rounded transition-colors"
                      >
                        <Edit className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteClick(assessment)}
                        className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <h4 className="text-base font-bold text-gray-900 mb-1">{assessment.name}</h4>
                  <span className="text-xs bg-white px-2 py-1 rounded text-gray-700 font-medium">
                    {assessment.abbreviation}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              Delete Assessment Type?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{assessmentToDelete?.name}</strong>? 
              This action cannot be undone and may affect existing exams.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)} disabled={deleting}>
              Cancel
            </Button>
            <Button 
              onClick={handleDeleteConfirm} 
              disabled={deleting}
              className="bg-red-600 hover:bg-red-700"
            >
              {deleting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}