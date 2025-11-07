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
      const data = await api.get(`/api/school/academics/curricula/${curriculumId}`);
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
      router.back();
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (formData.level_starts_from >= formData.level_ends_at) {
      toast.error('Level start must be less than level end');
      return;
    }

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

  // Consistent class for select fields
  const commonSelectClasses = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-school-primary-purple";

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

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="text-gray-700 hover:text-gray-900 hover:bg-gray-100 px-2"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Curriculum Details
      </Button>

      {/* Header - Lime Green Accent */}
      <div 
        className="rounded-xl p-6 border shadow-sm"
        style={{ 
          backgroundColor: '#D0E76A',
          borderColor: '#bcd654'
        }}
      >
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Edit Curriculum</h1>
        <p className="text-gray-800">
          Update curriculum information and configuration
        </p>
      </div>

      {/* Form Container */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-8 border border-gray-100 shadow-sm space-y-8">
        
        {/* Name & Code */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <Label htmlFor="name" className="text-sm font-medium mb-2 block">
              Curriculum Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., 8-4-4 PRIMARY"
              required
              className="focus:ring-school-primary-purple focus:border-school-primary-purple"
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
              placeholder="e.g., 002"
              required
              disabled
              className="bg-gray-50 cursor-not-allowed"
            />
            <p className="text-xs text-gray-500 mt-1.5">
              Code cannot be changed after creation
            </p>
          </div>
        </div>

        {/* Session Name */}
        <div>
          <Label htmlFor="session_name" className="text-sm font-medium mb-2 block">
            Session Name <span className="text-red-500">*</span>
          </Label>
          <select
            id="session_name"
            value={formData.session_name}
            onChange={(e) => setFormData({ ...formData, session_name: e.target.value })}
            className={commonSelectClasses} 
            required
          >
            <option value="term">Term</option>
            <option value="trimester">Trimester</option>
            <option value="semester">Semester</option>
          </select>
          <p className="text-xs text-gray-500 mt-1.5">
            How your academic year is divided
          </p>
        </div>

        {/* Level Name */}
        <div>
          <Label htmlFor="level_name" className="text-sm font-medium mb-2 block">
            Level Name <span className="text-red-500">*</span>
          </Label>
          <select
            id="level_name"
            value={formData.level_name}
            onChange={(e) => setFormData({ ...formData, level_name: e.target.value })}
            className={commonSelectClasses} 
            required
          >
            <option value="standard">Standard</option>
            <option value="grade">Grade</option>
            <option value="form">Form</option>
            <option value="level">Level</option>
            <option value="year">Year</option>
          </select>
          <p className="text-xs text-gray-500 mt-1.5">
            What to call each level (e.g., Grade 1, Standard 6)
          </p>
        </div>

        {/* Level Range */}
        <div className="grid grid-cols-2 gap-6">
          <div>
            <Label htmlFor="level_starts_from" className="text-sm font-medium mb-2 block">
              Level Starts From <span className="text-red-500">*</span>
            </Label>
            <select
              id="level_starts_from"
              value={formData.level_starts_from}
              onChange={(e) => setFormData({ ...formData, level_starts_from: parseInt(e.target.value) })}
              className={commonSelectClasses}
              required
            >
              {Array.from({ length: 15 }, (_, i) => i + 1).map(num => (
                <option key={num} value={num}>{num}</option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="level_ends_at" className="text-sm font-medium mb-2 block">
              Level Ends At <span className="text-red-500">*</span>
            </Label>
            <select
              id="level_ends_at"
              value={formData.level_ends_at}
              onChange={(e) => setFormData({ ...formData, level_ends_at: parseInt(e.target.value) })}
              className={commonSelectClasses}
              required
            >
              {Array.from({ length: 15 }, (_, i) => i + 1).map(num => (
                <option key={num} value={num}>{num}</option>
              ))}
            </select>
          </div>
        </div>
        <p className="text-xs text-gray-500 -mt-4">
          Define the range of levels in this curriculum (e.g., {formData.level_name} {formData.level_starts_from} to {formData.level_name} {formData.level_ends_at})
        </p>

        {/* Action Buttons */}
        <div className="flex gap-4 pt-4 border-t border-gray-200">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={saving}
            className="flex-1"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={saving}
            className="flex-1 bg-school-primary-purple hover:bg-school-primary-purple/90"
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Updating...
              </>
            ) : (
              'Update Curriculum'
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}