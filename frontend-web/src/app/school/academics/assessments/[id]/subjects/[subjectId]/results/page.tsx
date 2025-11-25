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
  paper_number: number;
  code: string;
  name: string;
  abbreviation: string;
  max_score: number;
}

interface Classroom {
  id: number;
  name: string;
}

interface Subject {
  id: number;
  name: string;
  code: string;
  abbreviation: string;
}

interface PaperScore {
  score: string | number | null;
  grade: string;
  status: string;
}

interface StudentResult {
  enrollment_id: number;
  student_id: number;
  student_name: string;
  admission_number: string;
  papers: { [paperId: number]: PaperScore };
  total_score: number | null;
  total_grade: string;
  total_points: number | null;
  status: string;
}

export default function SubjectResultsPage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();

  const assessmentId = params.id as string;
  const subjectId = params.subjectId as string;
  const classroomId = searchParams.get('classroom');

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [subject, setSubject] = useState<Subject | null>(null);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [totalMaxScore, setTotalMaxScore] = useState(0);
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
  }, [assessmentId, subjectId, classroomId]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const data: any = await api.get(
        `/api/school/academics/assessments/${assessmentId}/subjects/${subjectId}/results/?classroom=${classroomId}`
      );
      setAssessment(data.assessment);
      setSubject(data.subject);
      setPapers(data.papers || []);
      setTotalMaxScore(data.total_max_score || 0);
      setClassroom(data.classroom);
      setResults(data.results || []);
    } catch (error: any) {
      console.error('Error fetching results data:', error);
      toast.error(error.message || 'Failed to fetch results data');
    } finally {
      setLoading(false);
    }
  };

  // Calculate grade for the entire subject (all papers)
  const calculateSubjectGrade = useCallback(async (enrollmentId: number) => {
    const currentResults = resultsRef.current;
    const studentResult = currentResults.find(r => r.enrollment_id === enrollmentId);
    if (!studentResult) return;

    // Check if all papers have scores and calculate total
    let totalScore = 0;
    let allPapersEntered = true;

    for (const paper of papers) {
      const paperData = studentResult.papers[paper.id];
      if (!paperData || paperData.score === null || paperData.score === '') {
        allPapersEntered = false;
        break;
      }
      const scoreNum = typeof paperData.score === 'string' ? parseFloat(paperData.score) : paperData.score;
      if (isNaN(scoreNum)) {
        allPapersEntered = false;
        break;
      }
      totalScore += scoreNum;
    }

    if (!allPapersEntered) {
      // Clear total grade if not all papers entered
      setResults(prev => prev.map(r =>
        r.enrollment_id === enrollmentId
          ? { ...r, total_score: null, total_grade: '', total_points: null }
          : r
      ));
      return;
    }

    // Calculate percentage locally for immediate display
    const percentage = totalMaxScore > 0 ? Math.round((totalScore / totalMaxScore) * 100) : 0;

    setCalculatingGrades(prev => new Set(prev).add(enrollmentId));

    try {
      // Get grade from backend based on percentage
      const data: any = await api.post(
        `/api/school/academics/assessments/${assessmentId}/subjects/${subjectId}/calculate-grade/`,
        {
          enrollment_id: enrollmentId,
          total_score: totalScore
        }
      );

      setResults(prev => prev.map(r =>
        r.enrollment_id === enrollmentId
          ? {
              ...r,
              total_score: percentage, // Store percentage instead of raw total
              total_grade: data.grade || '',
              total_points: data.points || null
            }
          : r
      ));
    } catch (error: any) {
      // If the endpoint fails, still show the percentage
      setResults(prev => prev.map(r =>
        r.enrollment_id === enrollmentId
          ? { ...r, total_score: percentage }
          : r
      ));
    } finally {
      setCalculatingGrades(prev => {
        const newSet = new Set(prev);
        newSet.delete(enrollmentId);
        return newSet;
      });
    }
  }, [assessmentId, subjectId, papers, totalMaxScore]);

  // Auto-save results
  const autoSaveResults = useCallback(async () => {
    try {
      setAutoSaving(true);

      const currentResults = resultsRef.current;

      const payload = {
        results: currentResults.map(r => ({
          enrollment_id: r.enrollment_id,
          papers: Object.fromEntries(
            Object.entries(r.papers).map(([paperId, data]) => [
              paperId,
              {
                score: data.status === 'present' && data.score !== null && data.score !== ''
                  ? (typeof data.score === 'string' ? data.score : String(data.score))
                  : null,
                status: data.status
              }
            ])
          ),
        }))
      };

      await api.post(
        `/api/school/academics/assessments/${assessmentId}/subjects/${subjectId}/results/?classroom=${classroomId}`,
        payload
      );
    } catch (error: any) {
      console.error('Error auto-saving results:', error);
    } finally {
      setAutoSaving(false);
    }
  }, [assessmentId, subjectId, classroomId]);

  const handleScoreChange = (enrollmentId: number, paperId: number, value: string) => {
    const paper = papers.find(p => p.id === paperId);
    let score: string | null = value === '' ? null : value;

    // Validate score doesn't exceed max_score
    if (score !== null && paper) {
      const scoreNum = parseFloat(score);
      if (!isNaN(scoreNum) && scoreNum > paper.max_score) {
        score = paper.max_score.toString();
        toast.error(`Score cannot exceed ${paper.max_score}`);
      }
      if (!isNaN(scoreNum) && scoreNum < 0) {
        score = '0';
        toast.error('Score cannot be negative');
      }
    }

    // Cancel previous auto-save timeout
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
        const newPapers = { ...result.papers };
        newPapers[paperId] = {
          ...newPapers[paperId],
          score: score,
          status: newPapers[paperId]?.status || 'present',
          grade: newPapers[paperId]?.grade || '',
        };
        return { ...result, papers: newPapers };
      }
      return result;
    }));

    // Calculate subject grade after 300ms delay
    gradeCalculationTimeoutRef.current[enrollmentId] = setTimeout(() => {
      calculateSubjectGrade(enrollmentId);
    }, 300);

    // Trigger auto-save after 1.5 seconds of inactivity
    saveTimeoutRef.current = setTimeout(() => {
      autoSaveResults();
    }, 1500);
  };

  const handleStatusChange = (enrollmentId: number, status: string) => {
    setResults(prev => prev.map(result => {
      if (result.enrollment_id === enrollmentId) {
        const newPapers = { ...result.papers };
        // Update status for all papers
        papers.forEach(paper => {
          newPapers[paper.id] = {
            score: status !== 'present' ? null : newPapers[paper.id]?.score,
            grade: status !== 'present' ? '-' : newPapers[paper.id]?.grade || '',
            status: status,
          };
        });
        return {
          ...result,
          papers: newPapers,
          status,
          total_grade: status !== 'present' ? '-' : '',
          total_score: status !== 'present' ? null : result.total_score,
          total_points: status !== 'present' ? null : result.total_points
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

  if (!assessment || !subject || !classroom) {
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
        <div className="grid grid-cols-4 gap-3 text-xs">
          <div>
            <span className="text-gray-500">Subject:</span>{' '}
            <span className="font-medium">{subject.name}</span>
          </div>
          <div>
            <span className="text-gray-500">Papers:</span>{' '}
            <span className="font-medium">{papers.length}</span>
          </div>
          <div>
            <span className="text-gray-500">Classroom:</span>{' '}
            <span className="font-medium">{classroom.name}</span>
          </div>
          <div>
            <span className="text-gray-500">Max Score:</span>{' '}
            <span className="font-medium">{totalMaxScore}</span>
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
                  {papers.map(paper => (
                    <th key={paper.id} className="text-center py-2 px-3 text-xs font-medium text-gray-700">
                      {paper.abbreviation || `P${paper.paper_number}`} (/{paper.max_score})
                    </th>
                  ))}
                  <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Status</th>
                  <th className="text-center py-2 px-3 text-xs font-medium text-gray-700">Grading (%)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {results.map((result) => {
                  const isNotPresent = result.status !== 'present';
                  return (
                    <tr key={result.enrollment_id} className="hover:bg-gray-50">
                      <td className="py-2 px-3 text-xs">
                        <div className="font-medium text-school-primary-navy">{result.student_name}</div>
                        <div className="text-gray-500 text-xs">{result.admission_number}</div>
                      </td>
                      {papers.map(paper => {
                        const paperData = result.papers[paper.id] || { score: null, status: 'present', grade: '' };
                        return (
                          <td key={paper.id} className="py-2 px-3 text-xs text-center">
                            <input
                              type="number"
                              min="0"
                              max={paper.max_score}
                              step="0.01"
                              value={paperData.score === null ? '' : paperData.score}
                              onChange={(e) => handleScoreChange(result.enrollment_id, paper.id, e.target.value)}
                              disabled={isNotPresent}
                              className="w-16 px-2 py-1 text-center border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy disabled:bg-gray-100 disabled:cursor-not-allowed"
                              placeholder="0"
                            />
                          </td>
                        );
                      })}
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
                            result.total_grade && result.total_grade !== '-'
                              ? 'bg-green-100 text-green-700 border border-green-200'
                              : 'bg-gray-100 text-gray-500 border border-gray-200'
                          }`}>
                            {result.total_grade && result.total_score !== null
                              ? `${result.total_grade} ${result.total_score}`
                              : result.total_score !== null
                                ? result.total_score
                                : '-'}
                          </span>
                          {result.status === 'retake' && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs bg-blue-100 text-blue-700 border border-blue-200">
                              R
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
