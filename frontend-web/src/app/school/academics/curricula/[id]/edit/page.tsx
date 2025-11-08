'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function EditCurriculumPage() {
  const router = useRouter();
  const params = useParams();
  const curriculumId = params.id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    session_name: 'term',
    level_name: 'grade',
    level_starts_from: 1,
    level_ends_at: 8,
  });

  useEffect(() => {
    fetchCurriculum();
  }, [curriculumId]);

  const fetchCurriculum = async () => {
    try {
      const data = await api.get<any>(`/api/school/academics/curricula/${curriculumId}`);
      setFormData({
        name: data.name,
        code: data.code,
        session_name: data.session_name,
        level_name: data.level_name,
        level_starts_from: data.level_starts_from,
        level_ends_at: data.level_ends_at,
      });
    } catch (error) {
      toast.error('Failed to load curriculum');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      await api.patch(`/api/school/academics/curricula/${curriculumId}`, formData);
      toast.success('Curriculum updated successfully');
      router.push(`/school/academics/curricula/${curriculumId}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to update curriculum');
    } finally {
      setSaving(false);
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

  return (
    <div className="max-w-2xl mx-auto space-y-6">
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
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Edit Curriculum</h1>
        <p className="text-gray-600">Update curriculum information</p>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-8 border border-gray-200 space-y-6">
        {/* Name & Code */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="name">Curriculum Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., 8-4-4 PRIMARY"
              required
            />
          </div>

          <div>
            <Label htmlFor="code">Code *</Label>
            <Input
              id="code"
              value={formData.code}
              onChange={(e) => setFormData({ ...formData, code: e.target.value })}
              placeholder="e.g., 002"
              required
              disabled
            />
            <p className="text-xs text-gray-500 mt-1">Code cannot be changed</p>
          </div>
        </div>

        {/* Session Name */}
        <div>
          <Label htmlFor="session_name">Session Name *</Label>
          <select
            id="session_name"
            value={formData.session_name}
            onChange={(e) => setFormData({ ...formData, session_name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="term">Term</option>
            <option value="trimester">Trimester</option>
            <option value="semester">Semester</option>
          </select>
        </div>

        {/* Level Name */}
        <div>
          <Label htmlFor="level_name">Level Name *</Label>
          <select
            id="level_name"
            value={formData.level_name}
            onChange={(e) => setFormData({ ...formData, level_name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            required
          >
            <option value="standard">Standard</option>
            <option value="grade">Grade</option>
            <option value="form">Form</option>
            <option value="level">Level</option>
            <option value="year">Year</option>
          </select>
        </div>

        {/* Level Range */}
        <div className="grid grid-cols-2 gap-6">
          <div>
            <Label htmlFor="level_starts_from">Level Starts From *</Label>
            <select
              id="level_starts_from"
              value={formData.level_starts_from}
              onChange={(e) => setFormData({ ...formData, level_starts_from: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                <option key={num} value={num}>{num}</option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="level_ends_at">Level Ends At *</Label>
            <select
              id="level_ends_at"
              value={formData.level_ends_at}
              onChange={(e) => setFormData({ ...formData, level_ends_at: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                <option key={num} value={num}>{num}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end pt-6 border-t border-gray-200">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="bg-school-primary-blue hover:bg-school-primary-violet"
          >
            {saving ? 'Saving...' : 'Update Curriculum'}
          </Button>
        </div>
      </form>
    </div>
  );
}