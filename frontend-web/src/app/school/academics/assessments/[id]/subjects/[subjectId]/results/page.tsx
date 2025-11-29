'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import {
  FileText,
  ArrowLeft,
  AlertTriangle,
  Check,
  Loader2,
  Lock,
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
  is_closed?: boolean;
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

    // If status is absent or irregularity, don't recalculate - keep X or Y grade
    if (studentResult.status === 'absent' || studentResult.status === 'irregularity') {
      return;
    }

    // Calculate total from papers that have scores (present papers only)
    let totalScore = 0;
    let totalMaxScoreForPresentPapers = 0;
    let hasAnyScore = false;

    for (const paper of papers) {
      const paperData = studentResult.papers[paper.id];

      // Count papers that are present or retake and have scores
      if (paperData && (paperData.status === 'present' || paperData.status === 'retake') && paperData.score !== null && paperData.score !== '') {
        const scoreNum = typeof paperData.score === 'string' ? parseFloat(paperData.score) : paperData.score;
        if (!isNaN(scoreNum)) {
          totalScore += scoreNum;
          totalMaxScoreForPresentPapers += paper.max_score;
          hasAnyScore = true;
        }
      } else if (paperData && (paperData.status === 'absent' || paperData.status === 'irregularity')) {
        // Paper is absent/irregularity - count as 0 but still add to max score
        totalMaxScoreForPresentPapers += paper.max_score;
      }
    }

    if (!hasAnyScore) {
      // Clear total grade if no papers have scores
      setResults(prev => prev.map(r =>
        r.enrollment_id === enrollmentId
          ? { ...r, total_score: null, total_grade: '', total_points: null }
          : r
      ));
      return;
    }

    // Calculate percentage based on total max score (all papers)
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
    // Don't try to save if assessment is closed
    if (assessment?.is_closed) {
      toast.error('This assessment is closed. No changes can be made.');
      return;
    }

    try {
      setAutoSaving(true);

      const currentResults = resultsRef.current;

      const payload = {
        results: currentResults.map(r => ({
          enrollment_id: r.enrollment_id,
          status: r.status, // Include overall status
          papers: Object.fromEntries(
            Object.entries(r.papers).map(([paperId, data]) => [
              paperId,
              {
                // Save score if it exists, regardless of status
                score: data.score !== null && data.score !== ''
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
      // Show error to user if assessment is closed
      if (error.message?.includes('closed') || error.status === 403) {
        toast.error('This assessment is closed. No changes can be made.');
      } else {
        toast.error(error.message || 'Failed to save results');
      }
    } finally {
      setAutoSaving(false);
    }
  }, [assessmentId, subjectId, classroomId, assessment?.is_closed]);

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
        const currentPaperStatus = newPapers[paperId]?.status || 'present';

        // If entering a score and current status is absent/irregularity, auto-switch to present
        const newStatus = (score !== null && score !== '' && (currentPaperStatus === 'absent' || currentPaperStatus === 'irregularity'))
          ? 'present'
          : currentPaperStatus;

        newPapers[paperId] = {
          ...newPapers[paperId],
          score: score,
          status: newStatus,
          grade: newPapers[paperId]?.grade || '',
        };

        // Check if all papers are now present to update overall status
        const allPapersPresent = papers.every(p => {
          const pData = p.id === paperId ? newPapers[paperId] : newPapers[p.id];
          return pData?.status === 'present';
        });

        // Check if any paper has absent or irregularity status
        const hasAbsent = papers.some(p => {
          const pData = p.id === paperId ? newPapers[paperId] : newPapers[p.id];
          return pData?.status === 'absent';
        });
        const hasIrregularity = papers.some(p => {
          const pData = p.id === paperId ? newPapers[paperId] : newPapers[p.id];
          return pData?.status === 'irregularity';
        });

        // Determine overall status
        let overallStatus = result.status;
        if (allPapersPresent) {
          overallStatus = 'present';
        } else if (hasAbsent && !hasIrregularity) {
          overallStatus = 'absent';
        } else if (hasIrregularity) {
          overallStatus = 'irregularity';
        }

        return { ...result, papers: newPapers, status: overallStatus };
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
    // Check if status is one that allows grading (present or retake)
    const allowsGrading = status === 'present' || status === 'retake';

    setResults(prev => prev.map(result => {
      if (result.enrollment_id === enrollmentId) {
        const newPapers = { ...result.papers };
        // Update status for all papers but keep scores if they exist
        papers.forEach(paper => {
          const existingScore = newPapers[paper.id]?.score;
          newPapers[paper.id] = {
            score: existingScore, // Keep existing score
            grade: allowsGrading ? newPapers[paper.id]?.grade || '' : '-',
            status: status,
          };
        });

        // Determine the total_grade display based on status
        let totalGrade = '';
        let totalScore: number | null = null;
        let totalPoints: number | null = null;
        if (status === 'absent') {
          totalGrade = 'X';
          totalScore = 0;
          totalPoints = 0;
        } else if (status === 'irregularity') {
          totalGrade = 'Y';
          totalScore = 0;
          totalPoints = 0;
        } else {
          // Present or Retake - keep existing values, will be recalculated
          totalGrade = result.total_grade;
          totalScore = result.total_score;
          totalPoints = result.total_points;
        }

        return {
          ...result,
          papers: newPapers,
          status,
          total_grade: totalGrade,
          total_score: totalScore,
          total_points: totalPoints
        };
      }
      return result;
    }));

    // Trigger grade recalculation for present and retake statuses
    if (status === 'present' || status === 'retake') {
      if (gradeCalculationTimeoutRef.current[enrollmentId]) {
        clearTimeout(gradeCalculationTimeoutRef.current[enrollmentId]);
      }
      gradeCalculationTimeoutRef.current[enrollmentId] = setTimeout(() => {
        calculateSubjectGrade(enrollmentId);
      }, 300);
    }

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

      {/* Closed Assessment Banner */}
      {assessment?.is_closed && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded flex items-center gap-2">
          <Lock className="w-4 h-4 text-red-600" />
          <span className="text-sm text-red-700 font-medium">
            This assessment is closed. No changes can be made.
          </span>
        </div>
      )}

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
                  const isAbsent = result.status === 'absent';
                  const isIrregularity = result.status === 'irregularity';
                  const isRetake = result.status === 'retake';

                  // Determine grading display based on status
                  const getGradingDisplay = () => {
                    if (isAbsent) {
                      return { text: 'X 0', className: 'bg-red-100 text-red-700 border border-red-200' };
                    }
                    if (isIrregularity) {
                      return { text: 'Y 0', className: 'bg-orange-100 text-orange-700 border border-orange-200' };
                    }
                    if (result.total_grade && result.total_score !== null) {
                      return {
                        text: `${result.total_grade} ${result.total_score}`,
                        className: 'bg-green-100 text-green-700 border border-green-200'
                      };
                    }
                    if (result.total_score !== null) {
                      return { text: String(result.total_score), className: 'bg-gray-100 text-gray-500 border border-gray-200' };
                    }
                    return { text: '-', className: 'bg-gray-100 text-gray-500 border border-gray-200' };
                  };

                  const gradingDisplay = getGradingDisplay();

                  return (
                    <tr key={result.enrollment_id} className="hover:bg-gray-50">
                      <td className="py-2 px-3 text-xs">
                        <div className="font-medium text-school-primary-navy">{result.student_name}</div>
                        <div className="text-gray-500 text-xs">{result.admission_number}</div>
                      </td>
                      {papers.map(paper => {
                        const paperData = result.papers[paper.id] || { score: null, status: 'present', grade: '' };
                        const paperIsAbsent = paperData.status === 'absent';
                        const paperIsIrregularity = paperData.status === 'irregularity';

                        return (
                          <td key={paper.id} className="py-2 px-3 text-xs text-center">
                            <input
                              type="number"
                              min="0"
                              max={paper.max_score}
                              step="0.01"
                              value={paperData.score === null ? '' : paperData.score}
                              onChange={(e) => handleScoreChange(result.enrollment_id, paper.id, e.target.value)}
                              disabled={assessment?.is_closed}
                              className={`w-16 px-2 py-1 text-center border rounded focus:outline-none focus:ring-1 focus:ring-school-primary-navy ${
                                paperIsAbsent ? 'border-red-300 bg-red-50' :
                                paperIsIrregularity ? 'border-orange-300 bg-orange-50' :
                                'border-gray-300'
                              } ${assessment?.is_closed ? 'bg-gray-100 cursor-not-allowed opacity-60' : ''}`}
                              placeholder="0"
                            />
                          </td>
                        );
                      })}
                      <td className="py-2 px-3 text-xs text-center">
                        <select
                          value={result.status}
                          onChange={(e) => handleStatusChange(result.enrollment_id, e.target.value)}
                          disabled={assessment?.is_closed}
                          className={`px-2 py-1 border rounded text-xs focus:outline-none focus:ring-1 focus:ring-school-primary-navy ${
                            isAbsent ? 'border-red-300 bg-red-50 text-red-700' :
                            isIrregularity ? 'border-orange-300 bg-orange-50 text-orange-700' :
                            'border-gray-300'
                          } ${assessment?.is_closed ? 'bg-gray-100 cursor-not-allowed opacity-60' : ''}`}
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
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-medium ${gradingDisplay.className}`}>
                            {gradingDisplay.text}
                          </span>
                          {isRetake && (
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
