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
	RefreshCw,
  Check,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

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

type TabType = 'details' | 'levels' | 'subjects' | 'grades' | 'presets' | 'assessments';

export default function CurriculumDetailPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;

  const [activeTab, setActiveTab] = useState<TabType>('details');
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
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.push('/school/academics/curricula')}
          className="text-school-primary-white bg-school-primary-blue hover:bg-school-primary-green px-0 mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Curricula
        </Button>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{curriculum.name}</h1>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span>Code: {curriculum.code}</span>
              <span>•</span>
              <span className="capitalize">{curriculum.session_name}</span>
              <span>•</span>
              <span className="capitalize">
                {curriculum.level_name} {curriculum.level_starts_from}-{curriculum.level_ends_at}
              </span>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push(`/school/academics/curricula/${curriculumId}/edit`)}
          >
            <Edit className="w-4 h-4 mr-2" />
            Edit
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex gap-8">
          {[
            { id: 'details', label: 'Curriculum Details', icon: BookOpen },
            { id: 'levels', label: 'Academic Levels', icon: Users },
            { id: 'subjects', label: 'Subjects', icon: BookOpen },
            { id: 'grades', label: 'Grades', icon: Award },
            { id: 'presets', label: 'Grading Presets', icon: BarChart3 },
            { id: 'assessments', label: 'Assessment Types', icon: FileText },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        {activeTab === 'details' && (
          <CurriculumDetailsTab curriculum={curriculum} />
        )}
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

// ===== CURRICULUM DETAILS TAB =====
function CurriculumDetailsTab({ curriculum }: { curriculum: Curriculum }) {
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-bold text-gray-900">Curriculum Details</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <Label className="text-gray-600">Code</Label>
          <p className="text-lg font-medium text-gray-900">{curriculum.code}</p>
        </div>

        <div>
          <Label className="text-gray-600">Branch</Label>
          <p className="text-lg font-medium text-gray-900">{curriculum.branch_name}</p>
        </div>

        <div>
          <Label className="text-gray-600">Session Name</Label>
          <p className="text-lg font-medium text-gray-900 capitalize">{curriculum.session_name}</p>
        </div>

        <div>
          <Label className="text-gray-600">Level Name</Label>
          <p className="text-lg font-medium text-gray-900 capitalize">{curriculum.level_name}</p>
        </div>

        <div>
          <Label className="text-gray-600">Level Starts From</Label>
          <p className="text-lg font-medium text-gray-900">{curriculum.level_starts_from}</p>
        </div>

        <div>
          <Label className="text-gray-600">Level Ends At</Label>
          <p className="text-lg font-medium text-gray-900">{curriculum.level_ends_at}</p>
        </div>
      </div>
    </div>
  );
}

// ===== LEVELS TAB =====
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
  const [formData, setFormData] = useState({
    level_number: curriculum.level_starts_from,
    abbreviation: '',
    name: '',
  });
  const [editingLevel, setEditingLevel] = useState<CurriculumLevel | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingLevel) {
        await api.patch(
          `/api/school/academics/curricula/${curriculumId}/levels/${editingLevel.id}`,
          formData
        );
        toast.success('Level updated successfully');
      } else {
        await api.post(
          `/api/school/academics/curricula/${curriculumId}/levels/create`,
          formData
        );
        toast.success('Level created successfully');
      }

      setFormData({
        level_number: curriculum.level_starts_from,
        abbreviation: '',
        name: '',
      });
      setShowForm(false);
      setEditingLevel(null);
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

  const handleDelete = async (level: CurriculumLevel) => {
    if (!confirm(`Delete ${level.abbreviation}?`)) return;

    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}/levels/${level.id}`);
      toast.success('Level deleted successfully');
      onRefresh();
    } catch (error) {
      toast.error('Failed to delete level');
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingLevel(null);
    setFormData({
      level_number: curriculum.level_starts_from,
      abbreviation: '',
      name: '',
    });
  };

  // Generate level options based on curriculum range
  const levelOptions = [];
  for (let i = curriculum.level_starts_from; i <= curriculum.level_ends_at; i++) {
    levelOptions.push(i);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">
          Academic Levels ({levels.length})
        </h2>
        {!showForm && (
          <Button
            onClick={() => setShowForm(true)}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Level
          </Button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">
            {editingLevel ? 'Edit Level' : 'Add New Level'}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="level_number">Level Number *</Label>
              <select
                id="level_number"
                value={formData.level_number}
                onChange={(e) => setFormData({ ...formData, level_number: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              <Label htmlFor="abbreviation">Abbreviation *</Label>
              <Input
                id="abbreviation"
                value={formData.abbreviation}
                onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                placeholder="e.g., STD6"
                required
              />
            </div>

            <div>
              <Label htmlFor="name">Name (Optional)</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Standard 6"
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={cancelForm}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-school-primary-blue hover:bg-school-primary-violet"
            >
              {loading ? 'Saving...' : editingLevel ? 'Update' : 'Add Level'}
            </Button>
          </div>
        </form>
      )}

      {/* Levels List */}
      {levels.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No levels added yet. Click "Add Level" to create one.
        </div>
      ) : (
        <div className="space-y-2">
          {levels.map((level) => (
            <div
              key={level.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div>
                <p className="font-semibold text-gray-900">{level.abbreviation}</p>
                <p className="text-sm text-gray-600">{level.name}</p>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => handleEdit(level)}
                  variant="outline"
                  size="sm"
                >
                  <Edit className="w-4 h-4" />
                </Button>
                <Button
                  onClick={() => handleDelete(level)}
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ===== SUBJECTS TAB =====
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
  const [formData, setFormData] = useState({
    name: '',
    abbreviation: '',
    code: '',
  });
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingSubject) {
        await api.patch(
          `/api/school/academics/curricula/${curriculumId}/subjects/${editingSubject.id}`,
          formData
        );
        toast.success('Subject updated successfully');
      } else {
        await api.post(
          `/api/school/academics/curricula/${curriculumId}/subjects/create`,
          formData
        );
        toast.success('Subject created successfully');
      }

      setFormData({ name: '', abbreviation: '', code: '' });
      setShowForm(false);
      setEditingSubject(null);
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

  const handleDelete = async (subject: Subject) => {
    if (!confirm(`Delete ${subject.name}?`)) return;

    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}/subjects/${subject.id}`);
      toast.success('Subject deleted successfully');
      onRefresh();
    } catch (error) {
      toast.error('Failed to delete subject');
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingSubject(null);
    setFormData({ name: '', abbreviation: '', code: '' });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">
          Subjects ({subjects.length})
        </h2>
        {!showForm && (
          <Button
            onClick={() => setShowForm(true)}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Subject
          </Button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">
            {editingSubject ? 'Edit Subject' : 'Add New Subject'}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="name">Subject Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., MATHEMATICS"
                required
              />
            </div>

            <div>
              <Label htmlFor="abbreviation">Abbreviation *</Label>
              <Input
                id="abbreviation"
                value={formData.abbreviation}
                onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                placeholder="e.g., MATH"
                required
              />
            </div>

            <div>
              <Label htmlFor="code">Code *</Label>
              <Input
                id="code"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                placeholder="e.g., MATH"
                required
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={cancelForm}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-school-primary-blue hover:bg-school-primary-violet"
            >
              {loading ? 'Saving...' : editingSubject ? 'Update' : 'Add Subject'}
            </Button>
          </div>
        </form>
      )}

      {/* Subjects Table */}
      {subjects.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No subjects added yet. Click "Add Subject" to create one.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Abbreviation
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Code
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {subjects.map((subject) => (
                <tr key={subject.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {subject.name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {subject.abbreviation}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {subject.code}
                  </td>
                  <td className="px-6 py-4 text-right text-sm">
                    <div className="flex gap-2 justify-end">
                      <Button
                        onClick={() => handleEdit(subject)}
                        variant="outline"
                        size="sm"
                      >
                        Update
                      </Button>
                      <Button
                        onClick={() => handleDelete(subject)}
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ===== GRADES TAB =====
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
  const [formData, setFormData] = useState({
    name: '',
    abbreviation: '',
    points: 0,
  });
  const [editingGrade, setEditingGrade] = useState<Grade | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingGrade) {
        await api.patch(
          `/api/school/academics/curricula/${curriculumId}/grades/${editingGrade.id}`,
          formData
        );
        toast.success('Grade updated successfully');
      } else {
        await api.post(
          `/api/school/academics/curricula/${curriculumId}/grades/create`,
          formData
        );
        toast.success('Grade created successfully');
      }

      setFormData({ name: '', abbreviation: '', points: 0 });
      setShowForm(false);
      setEditingGrade(null);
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

  const handleDelete = async (grade: Grade) => {
    if (!confirm(`Delete grade ${grade.name}?`)) return;

    try {
      await api.delete(`/api/school/academics/curricula/${curriculumId}/grades/${grade.id}`);
      toast.success('Grade deleted successfully');
      onRefresh();
    } catch (error) {
      toast.error('Failed to delete grade');
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingGrade(null);
    setFormData({ name: '', abbreviation: '', points: 0 });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">
          Grades ({grades.length})
        </h2>
        {!showForm && (
          <Button
            onClick={() => setShowForm(true)}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Grade
          </Button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">
            {editingGrade ? 'Edit Grade' : 'Add New Grade'}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label htmlFor="name">Grade Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., A"
                required
              />
            </div>

            <div>
              <Label htmlFor="abbreviation">Abbreviation *</Label>
              <Input
                id="abbreviation"
                value={formData.abbreviation}
                onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                placeholder="e.g., A"
                required
              />
            </div>

            <div>
              <Label htmlFor="points">Points *</Label>
              <Input
                id="points"
                type="number"
                value={formData.points}
                onChange={(e) => setFormData({ ...formData, points: parseInt(e.target.value) })}
                placeholder="e.g., 12"
                required
                min="0"
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={cancelForm}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-school-primary-blue hover:bg-school-primary-violet"
            >
              {loading ? 'Saving...' : editingGrade ? 'Update' : 'Add Grade'}
            </Button>
          </div>
        </form>
      )}

      {/* Grades Table */}
      {grades.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No grades added yet. Click "Add Grade" to create one.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Abbreviation
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Points
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {grades.map((grade) => (
                <tr key={grade.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {grade.name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {grade.abbreviation}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {grade.points}
                  </td>
                  <td className="px-6 py-4 text-right text-sm">
                    <div className="flex gap-2 justify-end">
                      <Button
                        onClick={() => handleEdit(grade)}
                        variant="outline"
                        size="sm"
                      >
                        Update
                      </Button>
                      <Button
                        onClick={() => handleDelete(grade)}
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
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
  const [formData, setFormData] = useState({
    name: '',
    best_pick_count: 5,
  });
  const [loading, setLoading] = useState(false);

  // NOTE: Renaming onRefresh to fetchPresets for clarity in this scope
  const fetchPresets = onRefresh; 

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      await api.post(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/create`,
        formData
      );
      toast.success('Grading preset created successfully');
      setFormData({ name: '', best_pick_count: 5 });
      setShowForm(false);
      fetchPresets(); // Use fetchPresets instead of onRefresh
    } catch (error: any) {
      toast.error(error.message || 'Failed to create grading preset');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (preset: GradingPreset) => {
    if (!confirm(`Delete ${preset.name}?`)) return;

    try {
      await api.delete(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${preset.id}`
      );
      toast.success('Grading preset deleted successfully');
      fetchPresets(); // Use fetchPresets instead of onRefresh
    } catch (error) {
      toast.error('Failed to delete grading preset');
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setFormData({ name: '', best_pick_count: 5 });
  };

  // Add this function for status refresh
  const refreshPresetStatus = async (presetId: number) => {
    try {
      const response = await api.post<{ new_status: string }>(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/refresh-status`
      );
      toast.success(`Status updated: ${response.new_status}`);
      // Refresh the page data
      fetchPresets();
    } catch (error: any) {
      toast.error(error.message || 'Failed to refresh status');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">
          Grading Presets ({presets.length})
        </h2>
        {!showForm && (
          <Button
            onClick={() => setShowForm(true)}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Grading Preset
          </Button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">Add New Grading Preset</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="preset_name">Preset Name *</Label>
              <Input
                id="preset_name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., CLASS 8"
                required
              />
            </div>

            <div>
              <Label htmlFor="best_pick_count">Best Pick Count *</Label>
              <Input
                id="best_pick_count"
                type="number"
                value={formData.best_pick_count}
                onChange={(e) => setFormData({ ...formData, best_pick_count: parseInt(e.target.value) })}
                placeholder="e.g., 5"
                required
                min="1"
              />
              <p className="text-xs text-gray-500 mt-1">
                Number of best subjects for mean grade calculation
              </p>
            </div>
          </div>

          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={cancelForm}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-school-primary-blue hover:bg-school-primary-violet"
            >
              {loading ? 'Creating...' : 'Create Preset'}
            </Button>
          </div>
        </form>
      )}

      {/* Presets List (Updated to a div-based list) */}
      {presets.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No grading presets added yet. Click "Add Grading Preset" to create one.
        </div>
      ) : (
        <div className="space-y-4">
          {presets.map((preset) => (
            <div
              key={preset.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-200"
            >
              <div>
                <h3 className="font-semibold text-gray-900">{preset.name}</h3>
                <p className="text-sm text-gray-600">
                  {preset.subject_count} subjects, Best **{preset.best_pick_count}**
                </p>
                <span
                  className={`inline-block px-2 py-1 rounded text-xs font-medium mt-1 ${
                    preset.status === 'complete' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                  }`}
                >
                  {preset.status}
                </span>
                {/* Note: The mock data doesn't include 'subjects_with_grading', 
                so I'm omitting that from the displayed status for now to avoid errors. 
                You can add it back once your API provides it. */}
              </div>
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={() => refreshPresetStatus(preset.id)}
                >
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Refresh Status
                </Button>
                <Button
                  size="sm"
                  onClick={() => router.push(
                    `/school/academics/curricula/${curriculumId}/grading-presets/${preset.id}`
                  )}
                >
                  View Details
                </Button>
                <Button
                  onClick={() => handleDelete(preset)}
                  variant="outline"
                  size="sm"
                  className="text-red-600 hover:text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ===== ASSESSMENT TYPES TAB =====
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
  const [formData, setFormData] = useState({
    name: '',
    abbreviation: '',
    is_featured: false,
  });
  const [editingAssessment, setEditingAssessment] = useState<AssessmentType | null>(null);
  const [loading, setLoading] = useState(false);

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
        await api.post(
          `/api/school/academics/curricula/${curriculumId}/assessment-types/create`,
          formData
        );
        toast.success('Assessment type created successfully');
      }

      setFormData({ name: '', abbreviation: '', is_featured: false });
      setShowForm(false);
      setEditingAssessment(null);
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

  const handleDelete = async (assessment: AssessmentType) => {
    if (!confirm(`Delete ${assessment.name}?`)) return;

    try {
      await api.delete(
        `/api/school/academics/curricula/${curriculumId}/assessment-types/${assessment.id}`
      );
      toast.success('Assessment type deleted successfully');
      onRefresh();
    } catch (error) {
      toast.error('Failed to delete assessment type');
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingAssessment(null);
    setFormData({ name: '', abbreviation: '', is_featured: false });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-gray-900">
          Assessment Types ({assessmentTypes.length})
        </h2>
        {!showForm && (
          <Button
            onClick={() => setShowForm(true)}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Assessment Type
          </Button>
        )}
      </div>

      {/* Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-gray-50 rounded-lg p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">
            {editingAssessment ? 'Edit Assessment Type' : 'Add New Assessment Type'}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="assessment_name">Name *</Label>
              <Input
                id="assessment_name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Midterm Exam"
                required
              />
            </div>

            <div>
              <Label htmlFor="assessment_abbreviation">Abbreviation *</Label>
              <Input
                id="assessment_abbreviation"
                value={formData.abbreviation}
                onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                placeholder="e.g., MID"
                required
              />
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_featured"
              checked={formData.is_featured}
              onChange={(e) => setFormData({ ...formData, is_featured: e.target.checked })}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <Label htmlFor="is_featured" className="cursor-pointer">
              Featured (show prominently)
            </Label>
          </div>

          <div className="flex gap-3 justify-end">
            <Button type="button" variant="outline" onClick={cancelForm}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading}
              className="bg-school-primary-blue hover:bg-school-primary-violet"
            >
              {loading ? 'Saving...' : editingAssessment ? 'Update' : 'Add Assessment Type'}
            </Button>
          </div>
        </form>
      )}

      {/* Assessment Types Table */}
      {assessmentTypes.length === 0 ? (
        <div className="text-center py-12 text-gray-500">
          No assessment types added yet. Click "Add Assessment Type" to create one.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Abbreviation
                </th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                  Featured
                </th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {assessmentTypes.map((assessment) => (
                <tr key={assessment.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    {assessment.name}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {assessment.abbreviation}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    {assessment.is_featured ? (
                      <span className="text-green-600 font-medium">Yes</span>
                    ) : (
                      <span className="text-gray-400">No</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right text-sm">
                    <div className="flex gap-2 justify-end">
                      <Button
                        onClick={() => handleEdit(assessment)}
                        variant="outline"
                        size="sm"
                      >
                        Update
                      </Button>
                      <Button
                        onClick={() => handleDelete(assessment)}
                        variant="outline"
                        size="sm"
                        className="text-red-600 hover:text-red-700 hover:bg-red-50"
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}