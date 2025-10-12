'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Plus, Edit, Trash2, X, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
    setLoading(true);

    try {
      if (editingGrading) {
        // Update existing grading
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
        // Create new grading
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
      setLoading(false);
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

  const handleDelete = async (grading: Grading) => {
    if (!confirm(`Delete grade ${grading.grade}?`)) return;

    try {
      await api.delete(
        `/api/school/academics/curricula/${curriculumId}/grading-presets/${presetId}/subjects/${subjectId}/gradings/${grading.id}`
      );
      toast.success('Grading deleted successfully');
      fetchGradings();
    } catch (error) {
      toast.error('Failed to delete grading');
    }
  };

  const cancelForm = () => {
    setShowForm(false);
    setEditingGrading(null);
    setFormData({ min_score: '', max_score: '', grade: '', remarks: '' });
  };

  if (loading && gradings.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-violet border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading gradings...</p>
        </div>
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
          Back to Grading Preset
        </Button>

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Subject Grading</h1>
            <p className="text-gray-600">
              {subjectName} - Define grading ranges and remarks
            </p>
          </div>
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
      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <div className="bg-white rounded-xl p-6 border border-gray-200">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">
              {editingGrading ? 'Edit Grade' : 'Add New Grade'}
            </h2>
            <button onClick={cancelForm} className="text-gray-400 hover:text-gray-600">
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="min_score">Minimum Score *</Label>
                <Input
                  id="min_score"
                  type="number"
                  step="0.01"
                  value={formData.min_score}
                  onChange={(e) => setFormData({ ...formData, min_score: e.target.value })}
                  placeholder="e.g., 79.50"
                  required
                />
              </div>

              <div>
                <Label htmlFor="max_score">Maximum Score *</Label>
                <Input
                  id="max_score"
                  type="number"
                  step="0.01"
                  value={formData.max_score}
                  onChange={(e) => setFormData({ ...formData, max_score: e.target.value })}
                  placeholder="e.g., 100.00"
                  required
                />
              </div>

              <div>
                <Label htmlFor="grade">Grade *</Label>
                <Input
                  id="grade"
                  value={formData.grade}
                  onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
                  placeholder="e.g., A"
                  required
                />
              </div>

              <div>
                <Label htmlFor="remarks">Remarks *</Label>
                <Input
                  id="remarks"
                  value={formData.remarks}
                  onChange={(e) => setFormData({ ...formData, remarks: e.target.value })}
                  placeholder="e.g., EXCELLENT"
                  required
                />
              </div>
            </div>

            <div className="flex gap-3 justify-end pt-4">
              <Button type="button" variant="outline" onClick={cancelForm}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={loading}
                className="bg-school-primary-blue hover:bg-school-primary-violet"
              >
                {loading ? 'Saving...' : editingGrading ? 'Update Grade' : 'Add Grade'}
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Gradings Table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {gradings.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No grading ranges defined yet. Click "Add Grade" to create one.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Minimum
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Maximum
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Grade
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                    Remarks
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-semibold text-gray-600 uppercase">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {gradings.map((grading) => (
                  <tr key={grading.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {grading.min_score.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900">
                      {grading.max_score.toFixed(2)}
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {grading.grade}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {grading.remarks}
                    </td>
                    <td className="px-6 py-4 text-right text-sm">
                      <div className="flex gap-2 justify-end">
                        <Button
                          onClick={() => handleEdit(grading)}
                          variant="outline"
                          size="sm"
                        >
                          Update
                        </Button>
                        <Button
                          onClick={() => handleDelete(grading)}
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

      {/* Info Box */}
      <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
        <h3 className="text-sm font-semibold text-blue-900 mb-2">Grading Tips</h3>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>Ensure grade ranges don't overlap</li>
          <li>Cover the full range from 0 to 100</li>
          <li>Order from highest to lowest score</li>
          <li>Use consistent grade naming (A, B+, B, etc.)</li>
        </ul>
      </div>
    </div>
  );
}