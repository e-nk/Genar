'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { 
  ArrowLeft, 
  Plus, 
  Trash2, 
  Settings, 
  CheckCircle,
  AlertTriangle,
  BookOpen,
  BarChart3,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { toast } from 'sonner';

interface PresetSubject {
  id: number;
  subject: number;
  subject_name: string;
  subject_code: string;
  subject_abbreviation: string;
  priority: number;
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
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [subjectToDelete, setSubjectToDelete] = useState<PresetSubject | null>(null);
  const [deleting, setDeleting] = useState(false);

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

  const handleDeleteClick = (subject: PresetSubject) => {
    setSubjectToDelete(subject);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!subjectToDelete) return;

    setDeleting(true);
    try {
      await api.delete(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectToDelete.subject}/remove`
      );
      toast.success('Subject removed from preset');
      setDeleteDialogOpen(false);
      setSubjectToDelete(null);
      fetchPreset();
    } catch (error) {
      toast.error('Failed to remove subject');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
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
    <>
      <div className="space-y-6 max-w-[1400px]">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="text-gray-700 hover:text-gray-900 px-0"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Curriculum
        </Button>

        {/* Header - Compact */}
        <div 
          className="rounded-lg border overflow-hidden"
          style={{ borderColor: '#bcd654' }}
        >
          <div 
            className="p-5"
            style={{ backgroundColor: '#D0E76A' }}
          >
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-1">
                <div 
                  className="p-3 rounded-lg"
                  style={{ backgroundColor: '#bcd654' }}
                >
                  <BarChart3 className="w-7 h-7 text-gray-800" />
                </div>
                <div>
                  <h1 className="text-xl font-bold text-gray-900">{preset.name}</h1>
                  <p className="text-sm text-gray-700 mt-1">
                    Best {preset.best_pick_count} of {preset.preset_subjects.length} subjects
                  </p>
                </div>
              </div>
              <span className={`px-3 py-1.5 rounded text-sm font-medium flex items-center gap-2 ${
                preset.status === 'complete'
                  ? 'bg-green-100 text-green-700'
                  : 'bg-yellow-100 text-yellow-700'
              }`}>
                {preset.status === 'complete' ? (
                  <><CheckCircle className="w-4 h-4" /> Complete</>
                ) : (
                  <><AlertTriangle className="w-4 h-4" /> Incomplete</>
                )}
              </span>
            </div>
          </div>

          {/* Info Bar */}
          <div className="bg-white border-t" style={{ borderColor: '#bcd654' }}>
            <div className="grid grid-cols-3 divide-x divide-gray-200">
              <div className="p-4 text-center">
                <p className="text-xs text-gray-600 mb-1">Total Subjects</p>
                <p className="text-2xl font-bold text-gray-900">{preset.preset_subjects.length}</p>
              </div>
              <div className="p-4 text-center">
                <p className="text-xs text-gray-600 mb-1">Best Pick Count</p>
                <p className="text-2xl font-bold text-gray-900">{preset.best_pick_count}</p>
              </div>
              <div className="p-4 text-center">
                <p className="text-xs text-gray-600 mb-1">Mean Grade Calculation</p>
                <p className="text-sm font-medium text-gray-900">Top {preset.best_pick_count} Scores</p>
              </div>
            </div>
          </div>
        </div>

        {/* Subjects Section */}
        <div className="bg-white rounded-lg border border-gray-200">
          <div className="p-5 border-b border-gray-200 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Subjects in Preset</h2>
              <p className="text-sm text-gray-600 mt-0.5">Configure grading for each subject</p>
            </div>
            {!showAddSubject && availableSubjects.length > 0 && (
              <Button
                onClick={() => setShowAddSubject(true)}
                size="sm"
                className="bg-school-primary-purple hover:bg-school-primary-purple/90"
              >
                <Plus className="w-4 h-4 mr-2" />
                Add Subject
              </Button>
            )}
          </div>

          {/* Add Subject Form */}
          {showAddSubject && (
            <div className="p-5 bg-gray-50 border-b border-gray-200">
              <h3 className="text-base font-semibold text-gray-900 mb-4">Add Subject to Preset</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <Label className="text-sm font-medium mb-2 block">Subject</Label>
                  <select
                    value={selectedSubject}
                    onChange={(e) => setSelectedSubject(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                  >
                    <option value="">Select subject...</option>
                    {availableSubjects.map(subject => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name} ({subject.code})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <Label className="text-sm font-medium mb-2 block">Priority</Label>
                  <input
                    type="number"
                    min="1"
                    value={priority}
                    onChange={(e) => setPriority(parseInt(e.target.value))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-4">
                <Button variant="outline" onClick={() => setShowAddSubject(false)} size="sm">
                  Cancel
                </Button>
                <Button onClick={handleAddSubject} size="sm" className="bg-school-primary-purple">
                  Add Subject
                </Button>
              </div>
            </div>
          )}

          {/* Subjects List */}
          <div className="p-5">
            {preset.preset_subjects.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-purple-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <BookOpen className="w-8 h-8 text-purple-600" />
                </div>
                <p className="text-gray-600 mb-4">No subjects in this preset yet</p>
                <Button
                  onClick={() => setShowAddSubject(true)}
                  size="sm"
                  className="bg-school-primary-purple hover:bg-school-primary-purple/90"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Add First Subject
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {preset.preset_subjects.map((ps: PresetSubject) => (
                  <div
                    key={ps.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <div className="p-2 bg-purple-100 rounded-lg">
                        <BookOpen className="w-5 h-5 text-purple-700" />
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{ps.subject_name}</p>
                        <p className="text-sm text-gray-600">
                          {ps.subject_code} • Priority: {ps.priority}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        onClick={() => router.push(
                          `/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${ps.subject}/grading`
                        )}
                        variant="outline"
                        size="sm"
                        className="text-school-primary-purple border-school-primary-purple/20 hover:bg-school-primary-purple/5"
                      >
                        <Settings className="w-4 h-4 mr-2" />
                        Configure Grading
                      </Button>
                      <Button
                        onClick={() => handleDeleteClick(ps)}
                        variant="outline"
                        size="sm"
                        className="text-red-600 border-red-200 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-5">
          <div className="flex gap-3">
            <BarChart3 className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <h3 className="text-base font-semibold text-blue-900 mb-1">Mean Grade Calculation</h3>
              <p className="text-sm text-blue-800">
                This preset will automatically select the best <strong>{preset.best_pick_count}</strong> subject 
                scores from the <strong>{preset.preset_subjects.length}</strong> subjects configured above 
                to calculate the overall mean grade for exams.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <div className="p-2 bg-red-100 rounded-lg">
                <AlertTriangle className="w-5 h-5 text-red-600" />
              </div>
              Remove Subject from Preset?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to remove <strong>{subjectToDelete?.subject_name}</strong> from this preset? 
              All grading configurations for this subject will be lost.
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
                  Removing...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Remove Subject
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}