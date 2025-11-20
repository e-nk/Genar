'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import {
  FileText,
  ArrowLeft,
  AlertTriangle,
  Check,
  Loader2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';

interface Assessment {
  id: number;
  academic_year_name: string;
  term_name: string;
  level_name: string;
  assessment_type_name: string;
}

interface Paper {
  id: number;
  paper_code: string;
  paper_name: string;
  subject_name: string;
  max_marks: number;
}

interface Classroom {
  id: number;
  name: string;
  full_name: string;
}

interface StudentResult {
  enrollment_id: number;
  student_id: number;
  student_name: string;
  admission_number: string;
  score: string | number | null;
  grade: string;
  points: number | null;
  status: string;
  remarks: string;
}

export default function ResultsSubmissionPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();

  const assessmentId = params.id as string;
  const paperId = params.paper_id as string;
  const classroomId = searchParams.get('classroom');

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [paper, setPaper] = useState<Paper | null>(null);
  const [classroom, setClassroom] = useState<Classroom | null>(null);
  const [results, setResults] = useState<StudentResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [autoSaving, setAutoSaving] = useState(false);
  const [calculatingGrades, setCalculatingGrades] = useState<Set<number>>(new Set());

  // Refs for debouncing
  const saveTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const gradeCalculationTimeoutRef = useRef<Record<number, NodeJS.Timeout>>({});
  const resultsRef = useRef<StudentResult[]>(results);

  // Keep resultsRef in sync with results state
  useEffect(() => {
    resultsRef.current = results;
  }, [results]);

  useEffect(() => {
    if (classroomId) {
      fetchData();
    }

    // Cleanup timeouts on unmount
    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
      Object.values(gradeCalculationTimeoutRef.current).forEach(timeout => clearTimeout(timeout));
    };
  }, [assessmentId, paperId, classroomId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data: any = await api.get(
        `/api/school/academics/assessments/${assessmentId}/results/${paperId}/?classroom=${classroomId}`
      );
      setAssessment(data.assessment);
      setPaper(data.paper);
      setClassroom(data.classroom);
      setResults(data.results || []);
    } catch (error: any) {
      console.error('Error fetching results data:', error);
      toast.error(error.message || 'Failed to fetch results data');
    } finally {
      setLoading(false);
    }
  };

  // Calculate grade in real-time
  const calculateGrade = useCallback(async (enrollmentId: number, score: string | number) => {
    const scoreNum = typeof score === 'string' ? parseFloat(score) : score;

    if (!scoreNum || scoreNum < 0 || isNaN(scoreNum)) {
      // Clear grade if score is invalid
      setResults(prev => prev.map(r =>
        r.enrollment_id === enrollmentId ? { ...r, grade: '-', points: null } : r
      ));
      return;
    }

    setCalculatingGrades(prev => new Set(prev).add(enrollmentId));

    try {
      const data: any = await api.post(
        `/api/school/academics/assessments/${assessmentId}/results/${paperId}/calculate-grade/`,
        {
          enrollment_id: enrollmentId,
          score: scoreNum
        }
      );

      setResults(prev => prev.map(r =>
        r.enrollment_id === enrollmentId
          ? {
              ...r,
              grade: data.grade || '-',
              points: data.points || null,
              remarks: r.remarks || data.remarks || ''
            }
          : r
      ));
    } catch (error: any) {
      console.error('Error calculating grade:', error);
      // Don't show error toast for grade calculation failures
    } finally {
      setCalculatingGrades(prev => {
        const newSet = new Set(prev);
        newSet.delete(enrollmentId);
        return newSet;
      });
    }
  }, [assessmentId, paperId]);

  // Auto-save results - use ref to avoid stale closure
  const autoSaveResults = useCallback(async () => {
    try {
      setAutoSaving(true);

      // Use resultsRef.current to get the latest state, not the stale closure
      const currentResults = resultsRef.current;

      const payload = {
        results: currentResults.map(r => ({
          enrollment_id: r.enrollment_id,
          score: r.status === 'present' && r.score ? (typeof r.score === 'string' ? r.score : String(r.score)) : null,
          status: r.status,
          remarks: r.remarks,
        })),
      };

      await api.post(
        `/api/school/academics/assessments/${assessmentId}/results/${paperId}/`,
        payload
      );
    } catch (error: any) {
      console.error('Error auto-saving results:', error);
      // Don't show error for auto-save failures
    } finally {
      setAutoSaving(false);
    }
  }, [assessmentId, paperId]);

  const handleScoreChange = (enrollmentId: number, value: string) => {
    // Keep as string to preserve decimal precision
    let score = value === '' ? null : value;

    // Validate score doesn't exceed max_marks
    if (score !== null && paper) {
      const scoreNum = parseFloat(score);
      if (!isNaN(scoreNum) && scoreNum > paper.max_marks) {
        // Clamp to max_marks
        score = paper.max_marks.toString();
        toast.error(`Score cannot exceed ${paper.max_marks}`);
      }
      if (!isNaN(scoreNum) && scoreNum < 0) {
        // Clamp to 0
        score = '0';
        toast.error('Score cannot be negative');
      }
    }

    // Cancel previous auto-save timeout FIRST before updating state
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    // Cancel previous grade calculation timeout for this enrollment
    if (gradeCalculationTimeoutRef.current[enrollmentId]) {
      clearTimeout(gradeCalculationTimeoutRef.current[enrollmentId]);
    }

    // Update state
    setResults(prev => prev.map(result => {
      if (result.enrollment_id === enrollmentId) {
        return { ...result, score };
      }
      return result;
    }));

    // Calculate grade after 300ms delay (real-time feel without hammering API)
    if (score !== null && score !== '') {
      const scoreNum = parseFloat(score);
      if (!isNaN(scoreNum) && scoreNum >= 0) {
        gradeCalculationTimeoutRef.current[enrollmentId] = setTimeout(() => {
          calculateGrade(enrollmentId, score);
        }, 300);
      }
    } else {
      // Clear grade immediately if score is cleared
      setResults(prev => prev.map(r =>
        r.enrollment_id === enrollmentId ? { ...r, grade: '-', points: null } : r
      ));
    }

    // Trigger auto-save after 1.5 seconds of inactivity (increased from 1 second)
    // This ensures faster typers complete their input before auto-save fires
    saveTimeoutRef.current = setTimeout(() => {
      autoSaveResults();
    }, 1500);
  };

  const handleStatusChange = (enrollmentId: number, status: string) => {
    setResults(prev => prev.map(result => {
      if (result.enrollment_id === enrollmentId) {
        return {
          ...result,
          status,
          grade: status !== 'present' ? '-' : result.grade,
          points: status !== 'present' ? null : result.points
        };
      }
      return result;
    }));

    // Trigger auto-save
    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }
    saveTimeoutRef.current = setTimeout(() => {
      autoSaveResults();
    }, 1000);
  };


  const handleBack = () => {
    router.push(`/school/academics/assessments/${assessmentId}/results`);
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-school-primary-navy"></div>
        </div>
      </A4Container>
    );
  }

  if (!assessment || !paper || !classroom) {
    return (
      <A4Container>
        <div className="text-center py-12 text-gray-500">
          <AlertTriangle className="w-12 h-12 mx-auto mb-3 text-red-500" />
          <p>Failed to load results data</p>
        </div>
      </A4Container>
    );
  }

  return (
    <A4Container>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <button
            onClick={handleBack}
            className="p-1 hover:bg-gray-100 rounded"
          >
            <ArrowLeft className="w-5 h-5 text-school-primary-navy" />
          </button>
          <FileText className="w-5 h-5 text-school-primary-navy" />
          <h1 className="text-xl font-semibold text-school-primary-navy">Submit Results</h1>
        </div>
        {autoSaving && (
          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Saving...</span>
          </div>
        )}
      </div>

      {/* Assessment Info */}
      <div className="mb-4 p-3 bg-white border border-gray-200 rounded">
        <div className="mb-2">
          <h2 className="font-medium text-school-primary-navy">
            {assessment.academic_year_name} {assessment.term_name} - {assessment.level_name} {assessment.assessment_type_name}
          </h2>
        </div>
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div>
            <span className="text-gray-500">Subject:</span>{' '}
            <span className="font-medium">{paper.subject_name}</span>
          </div>
          <div>
            <span className="text-gray-500">Paper:</span>{' '}
            <span className="font-medium">{paper.paper_code}</span>
          </div>
          <div>
            <span className="text-gray-500">Classroom:</span>{' '}
            <span className="font-medium">{classroom.full_name}</span>
          </div>
          <div>
            <span className="text-gray-500">Max Marks:</span>{' '}
            <span className="font-medium">{paper.max_marks}</span>
          </div>
          <div>
            <span className="text-gray-500">Students:</span>{' '}
            <span className="font-medium">{results.length}</span>
          </div>
        </div>
      </div>

      {/* Results Table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        {results.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>No students enrolled in this subject-classroom combination</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-2 px-3 text-xs font-medium text-gray-700">Student</th>
                  <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Score (/{paper.max_marks})</th>
                  <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Status</th>
                  <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Grade</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {results.map((result) => (
                  <tr key={result.enrollment_id} className="hover:bg-gray-50">
                    <td className="py-2 px-3 text-xs">
                      <div className="font-medium text-school-primary-navy">{result.student_name}</div>
                      <div className="text-gray-500 text-xs">{result.admission_number}</div>
                    </td>
                    <td className="py-2 px-3 text-xs text-center">
                      <input
                        type="number"
                        min="0"
                        max={paper.max_marks}
                        step="0.01"
                        value={result.score === null ? '' : result.score}
                        onChange={(e) => handleScoreChange(result.enrollment_id, e.target.value)}
                        disabled={result.status !== 'present'}
                        className="w-24 px-2 py-1 text-center border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy disabled:bg-gray-100 disabled:cursor-not-allowed"
                        placeholder="0"
                      />
                    </td>
                    <td className="py-2 px-3 text-xs text-center">
                      <select
                        value={result.status}
                        onChange={(e) => handleStatusChange(result.enrollment_id, e.target.value)}
                        className="px-2 py-1 border border-gray-300 rounded text-xs focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                      >
                        <option value="present">Present</option>
                        <option value="absent">Absent</option>
                        <option value="irregularity">Irregularity</option>
                        <option value="retake">Retake</option>
                      </select>
                    </td>
                    <td className="py-2 px-3 text-xs text-center">
                      <div className="flex items-center justify-center gap-1">
                        {calculatingGrades.has(result.enrollment_id) && (
                          <Loader2 className="w-3 h-3 animate-spin text-gray-400" />
                        )}
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${
                          result.grade && result.grade !== '-'
                            ? 'bg-green-100 text-green-700 border border-green-200'
                            : 'bg-gray-100 text-gray-500 border border-gray-200'
                        }`}>
                          {result.grade || '-'}
                        </span>
                        {result.status === 'retake' && (
                          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-blue-100 text-blue-700 border border-blue-200">
                            R
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Summary */}
      {results.length > 0 && (
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded">
          <div className="flex items-center gap-2 text-sm text-blue-700">
            <Check className="w-4 h-4" />
            <span>
              Grades calculated automatically in real-time. Changes are saved automatically.
            </span>
          </div>
        </div>
      )}
    </A4Container>
  );
}
