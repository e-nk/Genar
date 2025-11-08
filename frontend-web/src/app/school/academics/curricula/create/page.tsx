'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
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

  // Consistent class for select fields, using brand violet for focus
  const commonSelectClasses = "w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-violet focus:border-school-primary-violet";

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      
      {/* Back Button - Styled for visual alignment with violet */}
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="text-school-primary-white bg-school-primary-blue hover:bg-school-primary-purple px-0"
      >
        <ArrowLeft className="w-5 h-5 mr-2" />
        Back to Curricula List
      </Button>

      {/* Header - Green Accent Background */}
      <div className="bg-school-primary-green/90 rounded-xl p-6 border border-school-primary-green/50 shadow-md">
        <h1 className="text-3xl font-bold text-school-primary-black mb-2">Add New Curriculum</h1>
        <p className="text-school-primary-blue/90">
          Create a new curriculum structure by defining its name, code, session type, and academic level range.
        </p>
      </div>

      {/* Form Container - Clean and Professional */}
      <form onSubmit={handleSubmit} className="bg-white rounded-xl p-8 border border-gray-100 shadow-sm space-y-8">
        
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
              // Update focus ring to brand violet
              className="focus:border-school-primary-violet focus:ring-school-primary-violet"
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
              // Update focus ring to brand violet
              className="focus:border-school-primary-violet focus:ring-school-primary-violet"
            />
          </div>
        </div>

        {/* Session Name */}
        <div>
          <Label htmlFor="session_name">Session Name *</Label>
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
          <p className="text-xs text-gray-500 mt-1">
            How your academic year is divided
          </p>
        </div>

        {/* Level Name */}
        <div>
          <Label htmlFor="level_name">Level Name *</Label>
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
          <p className="text-xs text-gray-500 mt-1">
            What to call each level (e.g., Grade 1, Standard 6)
          </p>
        </div>

        {/* Level Range */}
        <div className="grid grid-cols-2 gap-6">
          <div>
            <Label htmlFor="level_starts_from">Level Starts From *</Label>
            <select
              id="level_starts_from"
              value={formData.level_starts_from}
              onChange={(e) => setFormData({ ...formData, level_starts_from: parseInt(e.target.value) })}
              className={commonSelectClasses} 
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
              className={commonSelectClasses} 
              required
            >
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(num => (
                <option key={num} value={num}>{num}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end pt-6 border-t border-gray-100">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={loading}
            // Primary action button using brand violet
            className="bg-school-primary-violet hover:bg-school-primary-blue transition-colors"
          >
            {loading ? 'Creating...' : 'Create Curriculum'}
          </Button>
        </div>
      </form>
    </div>
  );
}