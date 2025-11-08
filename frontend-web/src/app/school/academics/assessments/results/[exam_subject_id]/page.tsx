'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { ArrowLeft, Save, CheckCircle, AlertCircle, Search, BookOpen } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

interface Student {
  id: number;
  student_name: string;
  admission_number: string;
  marks_obtained: number | null;
  is_absent: boolean;
  teacher_comment: string;
}

interface ExamSubject {
  id: number;
  subject_name: string;
  subject_code: string;
  teacher_name: string;
  max_marks: number;
  pass_mark: number;
  marks_submitted: boolean;
  exam: {
    id: number;
    name: string;
    classroom_name: string;
  };
}

export default function ResultsEntryPage() {
  const router = useRouter();
  const params = useParams();
  const examSubjectId = params.exam_subject_id as string;

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [examSubject, setExamSubject] = useState<ExamSubject | null>(null);
  const [results, setResults] = useState<Student[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [hasChanges, setHasChanges] = useState(false);

  useEffect(() => {
    fetchResults();
  }, [examSubjectId]);

  const fetchResults = async () => {
    try {
      const data = await api.get<{ exam_subject: ExamSubject; results: Student[] }>(
        `/api/school/assessments/exam-subjects/${examSubjectId}/results`
      );
      setExamSubject(data.exam_subject);
      setResults(data.results);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load results');
    } finally {
      setLoading(false);
    }
  };

  const updateResult = (studentId: number, field: keyof Student, value: any) => {
    setResults(results.map(result =>
      result.id === studentId ? { ...result, [field]: value } : result
    ));
    setHasChanges(true);
  };

  const markAllPresent = () => {
    setResults(results.map(result => ({ ...result, is_absent: false })));
    setHasChanges(true);
    toast.success('All students marked present');
  };

  const handleSave = async () => {
    setSaving(true);

    try {
      const payload = {
        results: results.map(r => ({
          student_id: r.id,
          marks_obtained: r.is_absent ? null : r.marks_obtained,
          is_absent: r.is_absent,
          absence_reason: r.is_absent ? 'Absent' : '',
          teacher_comment: r.teacher_comment || '',
        }))
      };

      await api.post(`/api/school/assessments/exam-subjects/${examSubjectId}/results`, payload);
      toast.success('Results saved successfully');
      setHasChanges(false);
      fetchResults();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save results');
    } finally {
      setSaving(false);
    }
  };

  const filteredResults = results.filter(result =>
    result.student_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    result.admission_number.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const stats = {
    total: results.length,
    entered: results.filter(r => r.marks_obtained !== null || r.is_absent).length,
    absent: results.filter(r => r.is_absent).length,
    passed: results.filter(r => r.marks_obtained && r.marks_obtained >= (examSubject?.pass_mark || 0)).length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading results...</p>
        </div>
      </div>
    );
  }

  if (!examSubject) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Exam subject not found</p>
        <Button onClick={() => router.back()} className="mt-4 bg-school-primary-purple hover:bg-school-primary-purple/90">
          Go Back
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1600px]">
      {/* Back Button - FIXED with router.back() */}
      <Button
        variant="ghost"
        onClick={() => router.back()}
        className="hover:bg-gray-100"
        size="sm"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Exam
      </Button>

      {/* Lime Green Header */}
      <div 
        className="rounded-lg border overflow-hidden"
        style={{ borderColor: '#bcd654' }}
      >
        <div 
          className="p-5"
          style={{ backgroundColor: '#D0E76A' }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div 
                className="p-2 rounded-lg"
                style={{ backgroundColor: '#bcd654' }}
              >
                <BookOpen className="w-6 h-6 text-gray-800" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">Enter Results</h1>
                <div className="flex items-center gap-2 text-sm text-gray-700 mt-1">
                  <span>{examSubject.subject_name} ({examSubject.subject_code})</span>
                  <span>•</span>
                  <span>{examSubject.exam.classroom_name}</span>
                  <span>•</span>
                  <span>Teacher: {examSubject.teacher_name}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {examSubject.marks_submitted && (
                <span className="inline-flex items-center px-3 py-1 rounded text-xs font-semibold bg-green-100 text-green-700">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Submitted
                </span>
              )}
              <Button
                onClick={handleSave}
                disabled={!hasChanges || saving}
                size="sm"
                className="bg-school-primary-purple hover:bg-school-primary-purple/90"
              >
                <Save className="w-4 h-4 mr-2" />
                {saving ? 'Saving...' : 'Save Results'}
              </Button>
            </div>
          </div>
        </div>

        {/* Stats Bar */}
        <div 
          className="grid grid-cols-4 bg-white border-t"
          style={{ borderColor: '#bcd654' }}
        >
          <div className="text-center p-4 border-r border-gray-200">
            <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
            <p className="text-xs text-gray-600 mt-1">Total Students</p>
          </div>
          <div className="text-center p-4 border-r border-gray-200">
            <p className="text-2xl font-bold text-blue-600">{stats.entered}</p>
            <p className="text-xs text-gray-600 mt-1">Results Entered</p>
            <p className="text-xs text-gray-500 mt-0.5">
              {stats.total > 0 ? Math.round((stats.entered / stats.total) * 100) : 0}% complete
            </p>
          </div>
          <div className="text-center p-4 border-r border-gray-200">
            <p className="text-2xl font-bold text-red-600">{stats.absent}</p>
            <p className="text-xs text-gray-600 mt-1">Absent</p>
          </div>
          <div className="text-center p-4">
            <p className="text-2xl font-bold text-green-600">{stats.passed}</p>
            <p className="text-xs text-gray-600 mt-1">Passed</p>
            <p className="text-xs text-gray-500 mt-0.5">
              Pass mark: {examSubject.pass_mark}/{examSubject.max_marks}
            </p>
          </div>
        </div>
      </div>

      {/* Search & Actions */}
      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or admission number..."
            className="pl-10"
          />
        </div>
        <Button
          onClick={markAllPresent}
          variant="outline"
          size="sm"
        >
          <CheckCircle className="w-4 h-4 mr-2" />
          Mark All Present
        </Button>
      </div>

      {/* Results Table */}
      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <table className="w-full">
          <thead style={{ backgroundColor: '#D0E76A' }}>
            <tr>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900 w-12">
                #
              </th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                Student
              </th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                Admission No.
              </th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900 w-32">
                Marks (/{examSubject.max_marks})
              </th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900 w-24">
                Absent
              </th>
              <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                Comment
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {filteredResults.map((result, index) => {
              const isPassed = result.marks_obtained && result.marks_obtained >= examSubject.pass_mark;
              const isFailed = result.marks_obtained !== null && result.marks_obtained < examSubject.pass_mark;

              return (
                <tr key={result.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-sm text-gray-600">
                    {index + 1}
                  </td>
                  <td className="px-6 py-4">
                    <p className="font-medium text-gray-900">{result.student_name}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-600">{result.admission_number}</p>
                  </td>
                  <td className="px-6 py-4">
                    <input
                      type="number"
                      min="0"
                      max={examSubject.max_marks}
                      value={result.is_absent ? '' : (result.marks_obtained || '')}
                      onChange={(e) => updateResult(result.id, 'marks_obtained', e.target.value ? parseFloat(e.target.value) : null)}
                      disabled={result.is_absent}
                      className={`w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple ${
                        result.is_absent ? 'bg-gray-100 cursor-not-allowed' : 
                        isPassed ? 'border-green-300 bg-green-50' :
                        isFailed ? 'border-red-300 bg-red-50' :
                        'border-gray-300'
                      }`}
                      placeholder="--"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <input
                      type="checkbox"
                      checked={result.is_absent}
                      onChange={(e) => {
                        updateResult(result.id, 'is_absent', e.target.checked);
                        if (e.target.checked) {
                          updateResult(result.id, 'marks_obtained', null);
                        }
                      }}
                      className="w-5 h-5 text-school-primary-purple rounded focus:ring-2 focus:ring-school-primary-purple border-gray-300"
                    />
                  </td>
                  <td className="px-6 py-4">
                    <input
                      type="text"
                      value={result.teacher_comment || ''}
                      onChange={(e) => updateResult(result.id, 'teacher_comment', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-purple"
                      placeholder="Optional comment..."
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Unsaved Changes Warning - RESTORED */}
      {hasChanges && (
        <div className="fixed bottom-6 right-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4 shadow-lg flex items-center gap-3 max-w-md z-50">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-medium text-yellow-900">You have unsaved changes</p>
            <p className="text-xs text-yellow-700">Don't forget to save your work</p>
          </div>
          <Button
            size="sm"
            onClick={handleSave}
            disabled={saving}
            className="bg-yellow-600 hover:bg-yellow-700"
          >
            Save Now
          </Button>
        </div>
      )}
    </div>
  );
}