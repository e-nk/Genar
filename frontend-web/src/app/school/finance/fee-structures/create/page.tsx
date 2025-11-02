'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { financeService } from '@/lib/financeService';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';

interface AcademicYear {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  is_active: boolean;
}

interface Curriculum {
  id: number;
  name: string;
  code: string;
}

interface Class {
  id: number;
  name: string;
  code: string;
  curriculum_name: string;
  level_name: string;
}

interface SessionForm {
  name: string;
  start_date: string;
  end_date: string;
  order: number;
}

export default function CreateFeeStructurePage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [curricula, setCurricula] = useState<Curriculum[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [filteredClasses, setFilteredClasses] = useState<Class[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    academic_year: '',
    curriculum: '',
    classes: [] as number[],
    is_active: true,
  });

  const [sessions, setSessions] = useState<SessionForm[]>([
    { name: 'Term 1', start_date: '', end_date: '', order: 1 },
    { name: 'Term 2', start_date: '', end_date: '', order: 2 },
    { name: 'Term 3', start_date: '', end_date: '', order: 3 },
  ]);

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    if (formData.curriculum) {
      const filtered = classes.filter(
        (cls) => cls.curriculum_name === curricula.find(c => c.id.toString() === formData.curriculum)?.name
      );
      setFilteredClasses(filtered);
    } else {
      setFilteredClasses([]);
    }
  }, [formData.curriculum, classes, curricula]);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [yearsData, curriculaData, classesData] = await Promise.all([
        api.get<{ academic_years: AcademicYear[] }>('/api/school/academics/academic-years'),
        api.get<{ curricula: Curriculum[] }>('/api/school/academics/curricula'),
        api.get<{ classrooms: Class[] }>('/api/school/academics/classrooms'),
      ]);
      
      setAcademicYears(yearsData.academic_years);
      setCurricula(curriculaData.curricula);
      setClasses(classesData.classrooms);

      // Auto-select current academic year
      const currentYear = yearsData.academic_years.find(y => y.is_current);
      if (currentYear) {
        setFormData(prev => ({ ...prev, academic_year: currentYear.id.toString() }));
      } else if (yearsData.academic_years.length > 0) {
        // If no current year, select the first one
        setFormData(prev => ({ ...prev, academic_year: yearsData.academic_years[0].id.toString() }));
      }
    } catch (error) {
      toast.error('Failed to load initial data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSession = () => {
    setSessions([
      ...sessions,
      {
        name: `Term ${sessions.length + 1}`,
        start_date: '',
        end_date: '',
        order: sessions.length + 1,
      },
    ]);
  };

  const handleRemoveSession = (index: number) => {
    if (sessions.length === 1) {
      toast.error('At least one session is required');
      return;
    }
    setSessions(sessions.filter((_, i) => i !== index));
  };

  const handleSessionChange = (index: number, field: keyof SessionForm, value: string | number) => {
    const updated = [...sessions];
    updated[index] = { ...updated[index], [field]: value };
    setSessions(updated);
  };

  const handleClassToggle = (classId: number) => {
    if (formData.classes.includes(classId)) {
      setFormData({
        ...formData,
        classes: formData.classes.filter((id) => id !== classId),
      });
    } else {
      setFormData({
        ...formData,
        classes: [...formData.classes, classId],
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim() || !formData.academic_year || !formData.curriculum) {
      toast.error('Please fill in all required fields');
      return;
    }

    if (formData.classes.length === 0) {
      toast.error('Please select at least one class');
      return;
    }

    // Validate sessions
    for (const session of sessions) {
      if (!session.name.trim() || !session.start_date || !session.end_date) {
        toast.error('Please fill in all session details');
        return;
      }
      if (new Date(session.start_date) >= new Date(session.end_date)) {
        toast.error(`${session.name}: Start date must be before end date`);
        return;
      }
    }

    try {
      setSubmitting(true);

      // Create fee structure
      const structure = await financeService.createFeeStructure({
        name: formData.name,
        academic_year: parseInt(formData.academic_year),
        curriculum: parseInt(formData.curriculum),
        classes: formData.classes,
        is_active: formData.is_active,
      });

      // Create sessions
      for (const session of sessions) {
        await financeService.createAcademicSession({
          fee_structure: structure.id,
          name: session.name,
          start_date: session.start_date,
          end_date: session.end_date,
          order: session.order,
          is_active: true,
        });
      }

      toast.success('Fee structure created successfully');
      router.push(`/school/finance/fee-structures/${structure.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create fee structure');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-blue"></div>
        </div>
      </A4Container>
    );
  }

  return (
    <A4Container>
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-gray-200 bg-school-primary-blue text-white rounded-t-lg">
          <button
            onClick={() => router.back()}
            className="p-1 hover:bg-white/10 rounded"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-lg font-semibold">Add Fee Structure</h1>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-6">
          {/* Basic Information */}
          <div>
            <h2 className="text-sm font-semibold text-gray-900 mb-3">Basic Information</h2>
            <div className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Academic Year *
                  </label>
                  <select
                    value={formData.academic_year}
                    onChange={(e) => setFormData({ ...formData, academic_year: e.target.value })}
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    required
                  >
                    <option value="">Select academic year</option>
                    {academicYears.map((year) => (
                      <option key={year.id} value={year.id}>
                        {year.name} {year.is_current && '(Current)'}
                      </option>
                    ))}
                  </select>
                  {academicYears.length === 0 && (
                    <p className="text-xs text-red-600 mt-1">
                      No academic years found. Please create one in Settings.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">
                    Curriculum *
                  </label>
                  <select
                    value={formData.curriculum}
                    onChange={(e) => setFormData({ ...formData, curriculum: e.target.value, classes: [] })}
                    className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                    required
                  >
                    <option value="">Select curriculum</option>
                    {curricula.map((curriculum) => (
                      <option key={curriculum.id} value={curriculum.id}>
                        {curriculum.name} ({curriculum.code})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                  placeholder="e.g., 2025 GRADE 9, 2025 A-LEVEL, 2025 YEAR 11"
                  required
                />
                <p className="text-xs text-gray-500 mt-1">
                  Example: 2025 CBC GRADE 9, 2024 8-4-4 FORM 1
                </p>
              </div>
            </div>
          </div>

          {/* Classes Selection */}
          {formData.curriculum && (
            <div>
              <h2 className="text-sm font-semibold text-gray-900 mb-3">
                Classrooms * <span className="text-gray-500 font-normal">({formData.classes.length} selected)</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto border border-gray-200 rounded p-3">
                {filteredClasses.length === 0 ? (
                  <p className="text-sm text-gray-500 col-span-full">No classes found for this curriculum</p>
                ) : (
                  filteredClasses.map((cls) => (
                    <label
                      key={cls.id}
                      className="flex items-center gap-2 p-2 border border-gray-200 rounded hover:bg-gray-50 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={formData.classes.includes(cls.id)}
                        onChange={() => handleClassToggle(cls.id)}
                        className="w-4 h-4 text-school-primary-blue focus:ring-school-primary-blue border-gray-300 rounded"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{cls.name}</p>
                        <p className="text-xs text-gray-500">{cls.code}</p>
                      </div>
                    </label>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Academic Sessions */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-gray-900">Academic Sessions *</h2>
              <button
                type="button"
                onClick={handleAddSession}
                className="flex items-center gap-1 px-2 py-1 text-xs bg-green-50 text-green-700 rounded hover:bg-green-100"
              >
                <Plus className="w-3 h-3" />
                Add Session
              </button>
            </div>

            <div className="space-y-3">
              {sessions.map((session, index) => (
                <div key={index} className="border border-gray-200 rounded p-3">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-medium text-gray-900">Session {index + 1}</h3>
                    {sessions.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveSession(index)}
                        className="p-1 text-red-600 hover:bg-red-50 rounded"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Name *
                      </label>
                      <input
                        type="text"
                        value={session.name}
                        onChange={(e) => handleSessionChange(index, 'name', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Start Date *
                      </label>
                      <input
                        type="date"
                        value={session.start_date}
                        onChange={(e) => handleSessionChange(index, 'start_date', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        End Date *
                      </label>
                      <input
                        type="date"
                        value={session.end_date}
                        onChange={(e) => handleSessionChange(index, 'end_date', e.target.value)}
                        className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
                        required
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Status */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="is_active"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="w-4 h-4 text-school-primary-blue focus:ring-school-primary-blue border-gray-300 rounded"
            />
            <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
              Active
            </label>
          </div>

          {/* Submit Buttons */}
          <div className="flex gap-2 pt-3">
            <button
              type="button"
              onClick={() => router.back()}
              className="flex-1 px-3 py-2 text-sm border border-gray-300 rounded text-gray-700 hover:bg-gray-50 transition-colors"
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-3 py-2 text-sm bg-school-primary-blue text-white rounded hover:bg-school-primary-violet transition-colors disabled:opacity-50"
              disabled={submitting}
            >
              {submitting ? 'Creating...' : 'Submit'}
            </button>
          </div>
        </form>
      </div>
    </A4Container>
  );
}