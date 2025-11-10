'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, BookOpen, Hash, Calendar, GraduationCap, TrendingUp } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';

export default function CreateCurriculumPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    session_name: 'term',
    level_name: 'grade',
    level_starts_from: 1,
    level_ends_at: 8,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validation
    if (formData.level_starts_from >= formData.level_ends_at) {
      toast.error('Starting level must be less than ending level');
      return;
    }
    
    setLoading(true);

    try {
      await api.post('/api/school/academics/curricula/create', formData);
      toast.success('Curriculum created successfully');
      router.push('/school/academics/curricula');
    } catch (error: any) {
      toast.error(error.message || 'Failed to create curriculum');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="text-gray-700 hover:text-gray-900 px-0"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Curricula
      </Button>

      {/* Lime Green Header */}
      <div 
        className="rounded-lg p-6 border"
        style={{ backgroundColor: '#D0E76A', borderColor: '#bcd654' }}
      >
        <div className="flex items-center gap-4">
          <div 
            className="p-3 rounded-lg"
            style={{ backgroundColor: '#bcd654' }}
          >
            <BookOpen className="w-8 h-8 text-gray-800" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Create New Curriculum</h1>
            <p className="text-gray-700 mt-1">
              Define your curriculum structure, sessions, and academic levels
            </p>
          </div>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information Card */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200">
            <div className="p-2 bg-blue-50 rounded-lg">
              <BookOpen className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Basic Information</h3>
              <p className="text-sm text-gray-600">Curriculum name and identification</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Curriculum Name */}
            <div>
              <Label htmlFor="name" className="text-sm font-medium text-gray-700 mb-2 block">
                Curriculum Name <span className="text-red-500">*</span>
              </Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., 8-4-4 Primary, CBC, IGCSE"
                required
                className="focus:border-school-primary-purple focus:ring-school-primary-purple"
              />
              <p className="text-xs text-gray-500 mt-1.5">The official name of the curriculum</p>
            </div>

            {/* Curriculum Code */}
            <div>
              <Label htmlFor="code" className="text-sm font-medium text-gray-700 mb-2 block">
                Curriculum Code <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Hash className="w-4 h-4 text-gray-400" />
                </div>
                <Input
                  id="code"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value })}
                  placeholder="e.g., 844-PRI, CBC-001"
                  required
                  className="pl-9 focus:border-school-primary-purple focus:ring-school-primary-purple"
                />
              </div>
              <p className="text-xs text-gray-500 mt-1.5">A unique identifier for this curriculum</p>
            </div>
          </div>
        </div>

        {/* Session Configuration Card */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-200">
            <div className="p-2 bg-purple-50 rounded-lg">
              <Calendar className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Session Configuration</h3>
              <p className="text-sm text-gray-600">How your academic year is structured</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Session Name */}
            <div>
              <Label htmlFor="session_name" className="text-sm font-medium text-gray-700 mb-2 block">
                Session Type <span className="text-red-500">*</span>
              </Label>
              <select
                id="session_name"
                value={formData.session_name}
                onChange={(e) => setFormData({ ...formData, session_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-school-primary-purple transition-colors"
                required
              >
                <option value="term">Term (3 per year)</option>
                <option value="trimester">Trimester (3 per year)</option>
                <option value="semester">Semester (2 per year)</option>
              </select>
              <p className="text-xs text-gray-500 mt-1.5">How your academic year is divided</p>
            </div>

            {/* Level Name */}
            <div>
              <Label htmlFor="level_name" className="text-sm font-medium text-gray-700 mb-2 block">
                Level Name <span className="text-red-500">*</span>
              </Label>
              <select
                id="level_name"
                value={formData.level_name}
                onChange={(e) => setFormData({ ...formData, level_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-school-primary-purple transition-colors"
                required
              >
                <option value="grade">Grade</option>
                <option value="standard">Standard</option>
                <option value="form">Form</option>
                <option value="level">Level</option>
                <option value="year">Year</option>
              </select>
              <p className="text-xs text-gray-500 mt-1.5">What to call each level (e.g., Grade 1, Standard 6)</p>
            </div>
          </div>
        </div>

        {/* Level Range Card */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center gap-3 mb-6 pb-4 border-gray-200">
            <div className="p-2 bg-green-50 rounded-lg">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-gray-900">Academic Level Range</h3>
              <p className="text-sm text-gray-600">Define the starting and ending levels</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Level Starts From */}
            <div>
              <Label htmlFor="level_starts_from" className="text-sm font-medium text-gray-700 mb-2 block">
                Starting Level <span className="text-red-500">*</span>
              </Label>
              <select
                id="level_starts_from"
                value={formData.level_starts_from}
                onChange={(e) => setFormData({ ...formData, level_starts_from: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-school-primary-purple transition-colors"
                required
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <option key={num} value={num}>
                    {formData.level_name.charAt(0).toUpperCase() + formData.level_name.slice(1)} {num}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1.5">First level in this curriculum</p>
            </div>

            {/* Level Ends At */}
            <div>
              <Label htmlFor="level_ends_at" className="text-sm font-medium text-gray-700 mb-2 block">
                Ending Level <span className="text-red-500">*</span>
              </Label>
              <select
                id="level_ends_at"
                value={formData.level_ends_at}
                onChange={(e) => setFormData({ ...formData, level_ends_at: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple focus:border-school-primary-purple transition-colors"
                required
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                  <option key={num} value={num}>
                    {formData.level_name.charAt(0).toUpperCase() + formData.level_name.slice(1)} {num}
                  </option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1.5">Last level in this curriculum</p>
            </div>
          </div>

          {/* Preview */}
          <div className="mt-6 p-4 rounded-lg border-2 border-dashed border-gray-200 bg-gray-50">
            <div className="flex items-center gap-2 mb-2">
              <GraduationCap className="w-4 h-4 text-gray-600" />
              <p className="text-sm font-medium text-gray-700">Preview</p>
            </div>
            <p className="text-sm text-gray-600">
              This curriculum will have{' '}
              <span className="font-semibold text-gray-900">
                {formData.level_ends_at - formData.level_starts_from + 1} levels
              </span>
              : {formData.level_name.charAt(0).toUpperCase() + formData.level_name.slice(1)} {formData.level_starts_from} to{' '}
              {formData.level_name.charAt(0).toUpperCase() + formData.level_name.slice(1)} {formData.level_ends_at}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={loading}
            className="bg-school-primary-purple hover:bg-school-primary-purple/90"
          >
            {loading ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Creating...
              </>
            ) : (
              <>
                <Save className="w-4 h-4 mr-2" />
                Create Curriculum
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}