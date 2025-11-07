'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { 
  ArrowLeft, 
  Plus, 
  Edit, 
  Trash2,
  Award,
  AlertTriangle,
  Save,
  X,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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

interface Grading {
  id: number;
  min_score: number;
  max_score: number;
  grade: string;
  remarks: string;
}

export default function SubjectGradingPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;
  const presetId = params.presetId as string;
  const subjectId = params.subjectId as string;

  const [gradings, setGradings] = useState<Grading[]>([]);
  const [subjectName, setSubjectName] = useState('');
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingGrading, setEditingGrading] = useState<Grading | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [gradingToDelete, setGradingToDelete] = useState<Grading | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  
  const [formData, setFormData] = useState({
    min_score: '',
    max_score: '',
    grade: '',
    remarks: '',
  });

  useEffect(() => {
    fetchGradings();
    fetchSubjectInfo();
  }, [subjectId]);

  const fetchGradings = async () => {
    try {
      const data = await api.get<{ gradings: Grading[] }>(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectId}/gradings`
      );
      setGradings(data.gradings);
    } catch (error) {
      toast.error('Failed to load gradings');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjectInfo = async () => {
    try {
      const data = await api.get<{ subjects: any[] }>(
        `/api/school/academics/curricula/${curriculumId}/subjects`
      );
      const subject = data.subjects.find((s: any) => s.id === parseInt(subjectId));
      if (subject) {
        setSubjectName(subject.name);
      }
    } catch (error) {
      console.error('Failed to load subject info');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (editingGrading) {
        await api.patch(
          `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectId}/gradings/${editingGrading.id}`,
          {
            min_score: parseFloat(formData.min_score),
            max_score: parseFloat(formData.max_score),
            grade: formData.grade,
            remarks: formData.remarks,
          }
        );
        toast.success('Grading updated successfully');
      } else {
        await api.post(
          `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectId}/gradings/create`,
          {
            min_score: parseFloat(formData.min_score),
            max_score: parseFloat(formData.max_score),
            grade: formData.grade,
            remarks: formData.remarks,
          }
        );
        toast.success('Grading added successfully');
      }

      setFormData({ min_score: '', max_score: '', grade: '', remarks: '' });
      setShowForm(false);
      setEditingGrading(null);
      fetchGradings();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save grading');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (grading: Grading) => {
    setEditingGrading(grading);
    setFormData({
      min_score: grading.min_score.toString(),
      max_score: grading.max_score.toString(),
      grade: grading.grade,
      remarks: grading.remarks,
    });
    setShowForm(true);
  };

  const handleDeleteClick = (grading: Grading) => {
    setGradingToDelete(grading);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!gradingToDelete) return;

    setDeleting(true);
    try {
      await api.delete(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectId}/gradings/${gradingToDelete.id}`
      );
      toast.success('Grading deleted successfully');
      setDeleteDialogOpen(false);
      setGradingToDelete(null);
      fetchGradings();
    } catch (error) {
      toast.error('Failed to delete grading');
    } finally {
      setDeleting(false);
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingGrading(null);
    setFormData({ min_score: '', max_score: '', grade: '', remarks: '' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[50vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600 text-sm">Loading grading configuration...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="max-w-[1400px]">
        {/* Compact Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.back()}
              className="text-gray-700 hover:text-gray-900 px-2"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <div 
              className="p-2 rounded-lg"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <Award className="w-5 h-5 text-gray-800" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-gray-900">Grading Configuration</h1>
              <p className="text-sm text-gray-600">{subjectName}</p>
            </div>
          </div>
          {!showForm && (
            <Button
              onClick={() => setShowForm(true)}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Add Grade Range
            </Button>
          )}
        </div>

        {/* 2-Column Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Left Column - Form (1/3) */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg border border-gray-200 p-4 sticky top-4">
              <h3 className="text-base font-semibold text-gray-900 mb-4">
                {showForm ? (editingGrading ? 'Edit Grade Range' : 'Add Grade Range') : 'Quick Add'}
              </h3>
              
              {!showForm ? (
                <div className="text-center py-8">
                  <Award className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <p className="text-sm text-gray-600 mb-4">
                    Click "Add Grade Range" to create a new grading range
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-3">
                  <div>
                    <Label className="text-xs font-medium mb-1.5 block">
                      Min Score <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.min_score}
                      onChange={(e) => setFormData({ ...formData, min_score: e.target.value })}
                      placeholder="e.g., 80"
                      required
                      className="h-9 text-sm focus:ring-school-primary-purple"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-medium mb-1.5 block">
                      Max Score <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.max_score}
                      onChange={(e) => setFormData({ ...formData, max_score: e.target.value })}
                      placeholder="e.g., 100"
                      required
                      className="h-9 text-sm focus:ring-school-primary-purple"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-medium mb-1.5 block">
                      Grade <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      value={formData.grade}
                      onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                      placeholder="e.g., A"
                      required
                      className="h-9 text-sm focus:ring-school-primary-purple"
                    />
                  </div>

                  <div>
                    <Label className="text-xs font-medium mb-1.5 block">
                      Remarks <span className="text-red-500">*</span>
                    </Label>
                    <Input
                      value={formData.remarks}
                      onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                      placeholder="e.g., Excellent"
                      required
                      className="h-9 text-sm focus:ring-school-primary-purple"
                    />
                  </div>

                  <div className="flex gap-2 pt-2">
                    <Button 
                      type="button" 
                      variant="outline" 
                      onClick={cancelForm} 
                      size="sm"
                      className="flex-1"
                    >
                      <X className="w-3 h-3 mr-1" />
                      Cancel
                    </Button>
                    <Button 
                      type="submit" 
                      disabled={saving} 
                      size="sm"
                      className="flex-1 bg-school-primary-purple hover:bg-school-primary-purple/90"
                    >
                      <Save className="w-3 h-3 mr-1" />
                      {saving ? 'Saving...' : editingGrading ? 'Update' : 'Add'}
                    </Button>
                  </div>
                </form>
              )}
            </div>
          </div>

          {/* Right Column - Table (2/3) */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div 
                className="px-4 py-3 border-b flex items-center justify-between"
                style={{ backgroundColor: '#D0E76A', borderColor: '#bcd654' }}
              >
                <h2 className="text-base font-semibold text-gray-900">Grade Ranges</h2>
                <span className="text-xs font-medium text-gray-700 bg-white px-2 py-1 rounded">
                  {gradings.length} {gradings.length === 1 ? 'Range' : 'Ranges'}
                </span>
              </div>

              {gradings.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Award className="w-8 h-8 text-orange-600" />
                  </div>
                  <p className="text-sm text-gray-600 mb-4">No grade ranges configured yet</p>
                  <Button
                    onClick={() => setShowForm(true)}
                    size="sm"
                    className="bg-school-primary-purple hover:bg-school-primary-purple/90"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add First Grade Range
                  </Button>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-50 border-b border-gray-200">
                      <tr>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-700 uppercase">
                          Grade
                        </th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-700 uppercase">
                          Score Range
                        </th>
                        <th className="text-left px-4 py-2 text-xs font-semibold text-gray-700 uppercase">
                          Remarks
                        </th>
                        <th className="text-right px-4 py-2 text-xs font-semibold text-gray-700 uppercase">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {gradings.map((grading) => (
                        <tr key={grading.id} className="hover:bg-gray-50 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              <div className="p-1.5 bg-orange-100 rounded">
                                <Award className="w-3.5 h-3.5 text-orange-700" />
                              </div>
                              <span className="text-base font-bold text-gray-900">
                                {grading.grade}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-sm font-medium text-gray-900">
                              {grading.min_score} - {grading.max_score}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <span className="text-sm text-gray-600">{grading.remarks}</span>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => handleEdit(grading)}
                                className="p-1.5 text-gray-600 hover:bg-gray-100 rounded transition-colors"
                                title="Edit"
                              >
                                <Edit className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDeleteClick(grading)}
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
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
              Delete Grade Range?
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to delete grade <strong>{gradingToDelete?.grade}</strong> 
              ({gradingToDelete?.min_score} - {gradingToDelete?.max_score})? 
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