'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import {
  FileText,
  Plus,
  X,
  Check,
  AlertTriangle,
  LockKeyhole,
  Unlock,
  ArrowDownWideNarrow,
  Tag,
  SquarePen,
  Trash2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';
import A4Container from '@/components/A4Container';
import { useConfirm } from '@/components/ui/confirm-dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface Assessment {
  id: number;
  academic_year_name: string;
  term_name: string;
  level_name: string;
  assessment_type_name: string;
  is_combined: boolean;
  status: string;
  is_closed: boolean;
  show_ranking: boolean;
}

interface Subject {
  id: number;
  name: string;
  code: string;
  abbreviation: string;
}

interface SubjectPaper {
  id: number;
  subject: number;
  subject_name: string;
  subject_code: string;
  subject_abbreviation: string;
  paper_name: string;
  paper_number: number;
  code: string;
  abbreviation: string;
  max_score: number;
  percentage_score: number;
  percentage_manual: boolean;
  status: string;
  subject_total_percentage: number; // Total % of all papers for this subject
  subject_total_max_score: number; // Total max score of all papers for this subject
  subject_status: string; // 'complete' if total % = 100, otherwise 'pending'
}

export default function SubjectPapersPage() {
  const router = useRouter();
  const params = useParams();
  const assessmentId = params.id as string;
  const confirm = useConfirm();

  const [assessment, setAssessment] = useState<Assessment | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [papers, setPapers] = useState<SubjectPaper[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingPaper, setEditingPaper] = useState<SubjectPaper | null>(null);

  const [formData, setFormData] = useState({
    subject: '',
    paper_name: '',
    paper_number: '',
    abbreviation: '',
    max_score: '',
    percentage_score: '', // Optional field
  });

  useEffect(() => {
    fetchAssessment();
    fetchSubjects();
    fetchPapers();
  }, [assessmentId]);

  const fetchAssessment = async () => {
    try {
      const data = await api.get<Assessment>(`/api/school/academics/assessments/${assessmentId}`);
      setAssessment(data);
    } catch (error) {
      toast.error('Failed to load assessment');
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const data = await api.get<{ subjects: Subject[] }>(`/api/school/academics/assessments/${assessmentId}/subjects/`);
      setSubjects(data.subjects || []);
    } catch (error) {
      console.error('Failed to load subjects');
    }
  };

  const fetchPapers = async () => {
    try {
      const data = await api.get<{ papers: SubjectPaper[] }>(`/api/school/academics/assessments/${assessmentId}/papers/`);
      setPapers(data.papers || []);
    } catch (error) {
      console.error('Failed to load papers');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const payload: any = {
        subject: parseInt(formData.subject),
        paper_name: formData.paper_name,
        paper_number: parseInt(formData.paper_number),
        abbreviation: formData.abbreviation,
        max_score: parseInt(formData.max_score),
      };

      // Only include percentage_score if provided, otherwise system computes it
      if (formData.percentage_score && formData.percentage_score.trim() !== '') {
        payload.percentage_score = parseFloat(formData.percentage_score);
      }

      if (editingPaper) {
        // Update existing paper
        await api.patch(`/api/school/academics/assessments/${assessmentId}/papers/${editingPaper.id}/`, payload);
        toast.success('Paper updated successfully');
      } else {
        // Create new paper
        await api.post(`/api/school/academics/assessments/${assessmentId}/papers/create/`, payload);
        toast.success('Paper added successfully');
      }

      setShowModal(false);
      setEditingPaper(null);
      setFormData({
        subject: '',
        paper_name: '',
        paper_number: '',
        abbreviation: '',
        max_score: '',
        percentage_score: '',
      });
      fetchPapers();
    } catch (error: any) {
      toast.error(error.message || 'Failed to save paper');
    }
  };

  const handleEdit = (paper: SubjectPaper) => {
    setEditingPaper(paper);
    setFormData({
      subject: paper.subject.toString(),
      paper_name: paper.paper_name,
      paper_number: paper.paper_number.toString(),
      abbreviation: paper.abbreviation,
      max_score: paper.max_score.toString(),
      percentage_score: paper.percentage_score ? paper.percentage_score.toString() : '',
    });
    setShowModal(true);
  };

  const handleCloseModal = () => {
    setShowModal(false);
    setEditingPaper(null);
    setFormData({
      subject: '',
      paper_name: '',
      paper_number: '',
      abbreviation: '',
      max_score: '',
      percentage_score: '',
    });
  };

  const handleDelete = async (paperId: number) => {
    const confirmed = await confirm({
      title: 'Delete Paper',
      message: 'Are you sure you want to delete this paper?',
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (!confirmed) return;

    try {
      await api.delete(`/api/school/academics/assessments/${assessmentId}/papers/${paperId}/`);
      toast.success('Paper deleted successfully');
      fetchPapers();
    } catch (error) {
      toast.error('Failed to delete paper');
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'complete':
        return 'bg-green-100 text-green-700';
      case 'pending':
        return 'bg-yellow-100 text-yellow-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  // Group papers by subject
  const groupedPapers = papers.reduce((acc, paper) => {
    if (!acc[paper.subject]) {
      acc[paper.subject] = {
        subject: {
          id: paper.subject,
          name: paper.subject_name,
          code: paper.subject_code,
          abbreviation: paper.subject_abbreviation,
        },
        papers: [],
        totalPercentage: paper.subject_total_percentage || 0,
        totalMaxScore: paper.subject_total_max_score || 0,
        status: paper.subject_status || 'pending', // Status based on % adding to 100
      };
    }
    acc[paper.subject].papers.push(paper);
    return acc;
  }, {} as Record<number, { subject: { id: number; name: string; code: string; abbreviation: string }; papers: SubjectPaper[]; totalPercentage: number; totalMaxScore: number; status: string }>);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!assessment) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Assessment not found</p>
      </div>
    );
  }

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-gray-700" />
              <h1 className="text-2xl font-bold text-gray-900">Subject Papers</h1>
            </div>
            <button
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Paper
            </button>
          </div>

          {/* Assessment Info and Status Pills */}
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-lg font-semibold text-gray-900">
              {assessment.academic_year_name} {assessment.level_name} {assessment.term_name} {assessment.is_combined ? 'Combined' : assessment.assessment_type_name}
            </h2>
            {assessment.is_combined && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                <Tag className="w-3.5 h-3.5" />
                Combined
              </span>
            )}
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium capitalize ${getStatusBadgeColor(assessment.status)}`}>
              {assessment.status === 'complete' ? (
                <Check className="w-3.5 h-3.5" />
              ) : (
                <AlertTriangle className="w-3.5 h-3.5" />
              )}
              {assessment.status}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
              assessment.is_closed ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
            }`}>
              {assessment.is_closed ? (
                <>
                  <LockKeyhole className="w-3.5 h-3.5" />
                  Closed
                </>
              ) : (
                <>
                  <Unlock className="w-3.5 h-3.5" />
                  Open
                </>
              )}
            </span>
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
              assessment.show_ranking ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}>
              <ArrowDownWideNarrow className="w-3.5 h-3.5" />
              {assessment.show_ranking ? 'Ranked' : 'Not Ranked'}
            </span>
          </div>

          {/* Papers Table */}
          {Object.keys(groupedPapers).length === 0 ? (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Papers Found</h3>
              <p className="text-gray-600 mb-6">Get started by adding subject papers for this assessment</p>
              <button
                onClick={() => setShowModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
              >
                <Plus className="w-4 h-4" />
                Add Paper
              </button>
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <table className="w-full">
                <thead className="border-b border-gray-200 bg-gray-50">
                  <tr>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Name</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Paper</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Code</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Abbrev.</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Max. Score</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">% Score</th>
                    <th className="text-left py-2 px-3 text-xs font-bold text-gray-700">Status</th>
                    <th className="text-right py-2 px-3 text-xs font-bold text-gray-700">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {Object.values(groupedPapers).map(({ subject, papers, totalPercentage, totalMaxScore, status }) => (
                    <React.Fragment key={`subject-group-${subject.id}`}>
                      {/* Subject Row */}
                      <tr className="bg-gray-50">
                        <td className="py-2 px-3">
                          <span className="text-xs font-bold text-gray-900">{subject.name}</span>
                        </td>
                        <td className="py-2 px-3 text-xs text-gray-500">{papers.length} paper{papers.length !== 1 ? 's' : ''}</td>
                        <td className="py-2 px-3">
                          <span className="text-xs font-bold text-gray-900">{subject.code}</span>
                        </td>
                        <td className="py-2 px-3">
                          <span className="text-xs font-bold text-gray-900">{subject.abbreviation}</span>
                        </td>
                        <td className="py-2 px-3">
                          <span className="text-xs font-bold text-gray-900">{totalMaxScore}</span>
                        </td>
                        <td className="py-2 px-3">
                          <span className={`text-xs font-bold ${Math.abs(totalPercentage - 100) < 0.01 ? 'text-green-700' : 'text-red-600'}`}>
                            {totalPercentage.toFixed(2)}%
                          </span>
                        </td>
                        <td className="py-2 px-3">
                          <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium capitalize ${getStatusBadgeColor(status)}`}>
                            {status === 'complete' ? (
                              <Check className="w-3 h-3" />
                            ) : (
                              <AlertTriangle className="w-3 h-3" />
                            )}
                            {status}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button className="text-red-600 hover:text-red-800 text-xs font-medium">
                            Delete
                          </button>
                        </td>
                      </tr>

                      {/* Paper Rows */}
                      {papers.map((paper) => (
                        <tr key={paper.id} className="hover:bg-gray-50">
                          <td className="py-2 px-3 pl-6">
                            <span className="text-xs text-gray-900">{paper.paper_name}</span>
                          </td>
                          <td className="py-2 px-3">
                            <span className="text-xs text-gray-900">Paper {paper.paper_number}</span>
                          </td>
                          <td className="py-2 px-3">
                            <span className="text-xs text-gray-900">{paper.code}</span>
                          </td>
                          <td className="py-2 px-3">
                            <span className="text-xs text-gray-900">{paper.abbreviation}</span>
                          </td>
                          <td className="py-2 px-3">
                            <span className="text-xs text-gray-900">{paper.max_score}</span>
                          </td>
                          <td className="py-2 px-3">
                            <span className={`text-xs ${paper.percentage_manual ? 'text-blue-600 font-medium' : 'text-gray-900'}`}>
                              {paper.percentage_score ? parseFloat(String(paper.percentage_score)).toFixed(2) : '0.00'}%
                              {paper.percentage_manual && <span className="ml-1 text-[10px] text-blue-500">(manual)</span>}
                            </span>
                          </td>
                          <td className="py-2 px-3 text-xs text-gray-400">-</td>
                          <td className="py-2 px-3 text-right">
                            <button
                              onClick={() => handleEdit(paper)}
                              className="text-school-primary-navy hover:opacity-80 text-xs font-medium mr-2"
                            >
                              Update
                            </button>
                            <button
                              onClick={() => handleDelete(paper.id)}
                              className="text-red-600 hover:text-red-800 text-xs font-medium"
                            >
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </A4Container>

      {/* Add Paper Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-6 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">
                {editingPaper ? 'Edit Paper Details' : 'Paper Details'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 hover:bg-black/10 rounded-lg transition-colors"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto flex flex-col">
              <div className="flex-1 p-6 space-y-4">
                {/* Subject */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Subject <span className="text-red-500">*</span>
                  </label>
                  <Select
                    value={formData.subject}
                    onValueChange={(value) => setFormData({ ...formData, subject: value })}
                  >
                    <SelectTrigger className="w-full h-11">
                      <SelectValue placeholder="Select subject" />
                    </SelectTrigger>
                    <SelectContent>
                      {subjects.map((subject) => (
                        <SelectItem key={subject.id} value={subject.id.toString()}>
                          {subject.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Paper Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Paper Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.paper_name}
                      onChange={(e) => setFormData({ ...formData, paper_name: e.target.value })}
                      className="w-full h-11 px-3 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                      placeholder="e.g., English Paper 1"
                      required
                    />
                  </div>

                  {/* Paper Number */}
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Paper Number <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={formData.paper_number}
                      onValueChange={(value) => setFormData({ ...formData, paper_number: value })}
                    >
                      <SelectTrigger className="w-full h-11">
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1</SelectItem>
                        <SelectItem value="2">2</SelectItem>
                        <SelectItem value="3">3</SelectItem>
                        <SelectItem value="4">4</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  {/* Abbreviation */}
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Abbreviation <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={formData.abbreviation}
                      onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                      className="w-full h-11 px-3 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                      placeholder="e.g., ENG1"
                      required
                    />
                  </div>

                  {/* Maximum Score */}
                  <div>
                    <label className="block text-sm font-medium text-gray-900 mb-2">
                      Maximum Score <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      value={formData.max_score}
                      onChange={(e) => setFormData({ ...formData, max_score: e.target.value })}
                      className="w-full h-11 px-3 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                      placeholder="e.g., 70"
                      min="1"
                      required
                    />
                  </div>
                </div>

                {/* Percentage Score (Optional) */}
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Percentage Score (Optional)
                  </label>
                  <input
                    type="number"
                    value={formData.percentage_score}
                    onChange={(e) => setFormData({ ...formData, percentage_score: e.target.value })}
                    className="w-full h-11 px-3 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                    placeholder="Leave empty for system to compute"
                    min="0"
                    max="100"
                    step="0.01"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Leave empty for the system to automatically compute the percentage score.
                  </p>
                </div>

              </div>

              {/* Footer */}
              <div className="px-6 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 text-sm text-gray-700 font-medium hover:bg-gray-200 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  {editingPaper ? 'Update' : 'Submit'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
