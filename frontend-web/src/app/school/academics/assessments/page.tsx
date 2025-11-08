'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Plus, 
  Search,
  Eye, 
  ClipboardCheck,
  Calendar,
  BookOpen,
  TrendingUp,
  FileText,
	BarChart3
} from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';

interface Exam {
  id: number;
  name: string;
  classroom_name: string;
  term_name: string;
  exam_type_name: string;
  status: string;
  start_date: string;
  end_date: string;
  subjects_count: number;
  students_count: number;
}

export default function AssessmentsPage() {
  const router = useRouter();
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchExams();
  }, [statusFilter]);

  const fetchExams = async () => {
    try {
      const params = statusFilter !== 'all' ? `?status=${statusFilter}` : '';
      const data = await api.get<{ exams: Exam[] }>(`/api/school/assessments/exams${params}`);
      setExams(data.exams);
    } catch (error: any) {
      toast.error(error.message || 'Failed to load exams');
    } finally {
      setLoading(false);
    }
  };

  const filteredExams = exams.filter(exam => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      exam.name.toLowerCase().includes(query) ||
      exam.classroom_name.toLowerCase().includes(query) ||
      exam.term_name.toLowerCase().includes(query) ||
      exam.exam_type_name.toLowerCase().includes(query)
    );
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-700';
      case 'published':
        return 'bg-blue-100 text-blue-700';
      case 'completed':
        return 'bg-green-100 text-green-700';
      case 'archived':
        return 'bg-orange-100 text-orange-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  const stats = {
    total: exams.length,
    draft: exams.filter(e => e.status === 'draft').length,
    published: exams.filter(e => e.status === 'published').length,
    completed: exams.filter(e => e.status === 'completed').length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-purple border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading exams...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-[1600px]">
      {/* Header */}
			<div className="flex items-center justify-between gap-4">
				<div>
					<h1 className="text-2xl font-bold text-gray-900">Assessments & Exams</h1>
					<p className="text-sm text-gray-600 mt-1">
						Manage exams, enter marks, and generate reports
					</p>
				</div>
				<div className="flex items-center gap-2">
					<Button
						onClick={() => router.push('/school/academics/assessments/reports')}
						size="sm"
						className="bg-school-primary-purple hover:bg-school-primary-purple/90"
					>
						<BarChart3 className="w-4 h-4 mr-2" />
						View Reports
					</Button>
					<Button
						onClick={() => router.push('/school/academics/assessments/exams/create')}
						size="sm"
						className="bg-school-primary-purple hover:bg-school-primary-purple/90"
					>
						<Plus className="w-4 h-4 mr-2" />
						Create Exam
					</Button>
				</div>
			</div>

      {/* Compact Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div 
              className="p-2 rounded-lg"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <FileText className="w-5 h-5 text-gray-800" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
              <p className="text-xs text-gray-600">Total Exams</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-100 rounded-lg">
              <ClipboardCheck className="w-5 h-5 text-gray-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.draft}</p>
              <p className="text-xs text-gray-600">Draft</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-100 rounded-lg">
              <BookOpen className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.published}</p>
              <p className="text-xs text-gray-600">Published</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-green-100 rounded-lg">
              <TrendingUp className="w-5 h-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-gray-900">{stats.completed}</p>
              <p className="text-xs text-gray-600">Completed</p>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex items-center gap-3">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search exams by name, classroom, term, or type..."
            className="pl-10"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1 bg-white border border-gray-200 rounded-lg p-1">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 text-sm rounded transition-colors ${
              statusFilter === 'all'
                ? 'bg-school-primary-purple text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            All
          </button>
          <button
            onClick={() => setStatusFilter('draft')}
            className={`px-3 py-1.5 text-sm rounded transition-colors ${
              statusFilter === 'draft'
                ? 'bg-gray-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Draft
          </button>
          <button
            onClick={() => setStatusFilter('published')}
            className={`px-3 py-1.5 text-sm rounded transition-colors ${
              statusFilter === 'published'
                ? 'bg-blue-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Published
          </button>
          <button
            onClick={() => setStatusFilter('completed')}
            className={`px-3 py-1.5 text-sm rounded transition-colors ${
              statusFilter === 'completed'
                ? 'bg-green-600 text-white'
                : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            Completed
          </button>
        </div>
      </div>

      {/* Exams Table */}
      {filteredExams.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
          <ClipboardCheck className="w-12 h-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">No Exams Found</h3>
          <p className="text-gray-600 mb-6">
            {searchQuery ? 'Try adjusting your search' : 'Get started by creating your first exam'}
          </p>
          {!searchQuery && (
            <Button
              onClick={() => router.push('/school/academics/assessments/exams/create')}
              size="sm"
              className="bg-school-primary-purple hover:bg-school-primary-purple/90"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Exam
            </Button>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead style={{ backgroundColor: '#D0E76A' }}>
              <tr>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                  Exam Name
                </th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                  Classroom
                </th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                  Term & Type
                </th>
                <th className="text-left px-6 py-3 text-sm font-semibold text-gray-900">
                  Dates
                </th>
                <th className="text-center px-6 py-3 text-sm font-semibold text-gray-900">
                  Subjects
                </th>
                <th className="text-center px-6 py-3 text-sm font-semibold text-gray-900">
                  Status
                </th>
                <th className="text-right px-6 py-3 text-sm font-semibold text-gray-900">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredExams.map((exam) => (
                <tr key={exam.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="font-semibold text-gray-900">{exam.name}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-600">{exam.classroom_name}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-900">{exam.term_name}</p>
                    <p className="text-xs text-gray-600">{exam.exam_type_name}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 text-xs text-gray-600">
                      <Calendar className="w-3 h-3" />
                      <span>
                        {new Date(exam.start_date).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric' 
                        })} - {new Date(exam.end_date).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className="text-sm font-medium text-gray-900">
                      {exam.subjects_count}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex items-center px-2.5 py-1 rounded text-xs font-semibold capitalize ${getStatusColor(exam.status)}`}>
                      {exam.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Button
                      onClick={() => router.push(`/school/academics/assessments/exams/${exam.id}`)}
                      variant="outline"
                      size="sm"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      View
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}