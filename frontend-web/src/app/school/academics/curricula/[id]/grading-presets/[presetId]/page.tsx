'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Plus, Trash2, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

interface PresetSubject {
  id: number;
  subject: number;
  subject_name: string;
  subject_code: string;
  subject_abbreviation: string;
  priority: number;
}

interface GradeRange {
  id?: number;
  min_score: number;
  max_score: number;
  grade: string;
  remarks: string;
}

interface Subject {
  id: number;
  name: string;
  code: string;
  abbreviation: string;
}

export default function GradingPresetDetailPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;
  const presetId = params.presetId as string;

  const [preset, setPreset] = useState<any>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [availableSubjects, setAvailableSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState('');
  const [priority, setPriority] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showAddSubject, setShowAddSubject] = useState(false);

  useEffect(() => {
    fetchPreset();
    fetchSubjects();
  }, [presetId]);

  const fetchPreset = async () => {
    try {
      const data = await api.get<any>(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}`
      );
      setPreset(data);
    } catch (error) {
      toast.error('Failed to load grading preset');
    } finally {
      setLoading(false);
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

  useEffect(() => {
    if (preset && subjects.length > 0) {
      // Filter out subjects already in the preset
      const presetSubjectIds = preset.preset_subjects.map((ps: PresetSubject) => ps.subject);
      const available = subjects.filter(s => !presetSubjectIds.includes(s.id));
      setAvailableSubjects(available);
    }
  }, [preset, subjects]);

  const handleAddSubject = async () => {
    if (!selectedSubject) {
      toast.error('Please select a subject');
      return;
    }

    try {
      await api.post(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/add`,
        { subject_id: parseInt(selectedSubject), priority }
      );
      toast.success('Subject added to preset');
      setSelectedSubject('');
      setPriority(1);
      setShowAddSubject(false);
      fetchPreset();
    } catch (error: any) {
      toast.error(error.message || 'Failed to add subject');
    }
  };

  const handleRemoveSubject = async (subjectId: number) => {
    if (!confirm('Remove this subject from the preset?')) return;

    try {
      await api.delete(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectId}/remove`
      );
      toast.success('Subject removed from preset');
      fetchPreset();
    } catch (error) {
      toast.error('Failed to remove subject');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading grading preset...</p>
        </div>
      </div>
    );
  }

  if (!preset) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Grading preset not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Curriculum
        </Button>

        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">{preset.name}</h1>
            <p className="text-gray-600">
              Best {preset.best_pick_count} of {preset.preset_subjects.length} subjects
            </p>
          </div>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${
            preset.status === 'complete' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
          }`}>
            {preset.status}
          </span>
        </div>
      </div>

      {/* Subjects in Preset */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-gray-900">Subjects ({preset.preset_subjects.length})</h2>
          {!showAddSubject && availableSubjects.length > 0 && (
            <Button
              onClick={() => setShowAddSubject(true)}
              className="bg-school-primary-blue hover:bg-school-primary-violet"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Subject
            </Button>
          )}
        </div>

        {/* Add Subject Form */}
        {showAddSubject && (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="subject">Select Subject *</Label>
                <select
                  id="subject"
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Choose subject...</option>
                  {availableSubjects.map(subject => (
                    <option key={subject.id} value={subject.id}>
                      {subject.name} ({subject.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="priority">Priority *</Label>
                <Input
                  id="priority"
                  type="number"
                  value={priority}
                  onChange={(e) => setPriority(parseInt(e.target.value))}
                  min="1"
                  required
                />
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleAddSubject}
                className="bg-school-primary-blue hover:bg-school-primary-violet"
                size="sm"
              >
                <Check className="w-4 h-4 mr-2" />
                Add
              </Button>
              <Button
                onClick={() => {
                  setShowAddSubject(false);
                  setSelectedSubject('');
                  setPriority(1);
                }}
                variant="outline"
                size="sm"
              >
                Cancel
              </Button>
            </div>
          </div>
        )}

        {/* Subject List */}
				{preset.preset_subjects.length === 0 ? (
					<div className="text-center py-8 text-gray-500">
						No subjects added yet. Click "Add Subject" to get started.
					</div>
				) : (
					<div className="space-y-2">
						{preset.preset_subjects.map((ps: PresetSubject) => (
							<div
								key={ps.id}
								className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
							>
								<div>
									<p className="font-semibold text-gray-900">{ps.subject_name}</p>
									<p className="text-sm text-gray-600">
										{ps.subject_code} • Priority: {ps.priority}
									</p>
								</div>
								<div className="flex gap-2">
									<Button
										onClick={() => router.push(
											`/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${ps.subject}/grading`
										)}
										variant="outline"
										size="sm"
										className="text-blue-600 hover:text-blue-700 hover:bg-blue-50"
									>
										View Grading
									</Button>
									<Button
										onClick={() => handleRemoveSubject(ps.subject)}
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

      {/* Mean Grade Configuration */}
      <div className="bg-white rounded-xl p-6 border border-gray-200">
        <h2 className="text-xl font-bold text-gray-900 mb-2">Mean Grade Configuration</h2>
        <p className="text-gray-600 mb-4">
          Best {preset.best_pick_count} subjects will be used to calculate the mean grade
        </p>
        
        <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> The grading system will automatically select the best {preset.best_pick_count} subject scores from the {preset.preset_subjects.length} subjects in this preset to calculate the overall mean grade.
          </p>
        </div>
      </div>
    </div>
  );
}