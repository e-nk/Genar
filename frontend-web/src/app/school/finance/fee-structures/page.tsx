
'use client';

import { useEffect, useState } from 'react';
import { Plus, Search, Eye, Calendar } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { financeService, FeeStructure } from '@/lib/financeService';
import A4Container from '@/components/A4Container';

export default function FeeStructuresPage() {
  const router = useRouter();
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchStructures();
  }, [searchTerm]);

  const fetchStructures = async () => {
    try {
      setLoading(true);
      const data = await financeService.getFeeStructures({
        search: searchTerm || undefined,
      });
      setStructures(data);
    } catch (error) {
      toast.error('Failed to load fee structures');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
    }).format(parseFloat(amount));
  };

  if (loading && structures.length === 0) {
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
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-semibold text-gray-900">Fee Structures</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              {structures.length}
            </span>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => router.push('/school/finance/fee-structures/create')}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-school-primary-blue text-white text-sm rounded hover:bg-school-primary-violet transition-colors"
            >
              <Plus className="w-4 h-4" />
              Add Fee Structure
            </button>
            <button
              onClick={() => router.push('/school/finance/optional-fee-items')}
              className="flex items-center gap-1.5 px-3 py-1.5 border border-gray-300 text-gray-700 text-sm rounded hover:bg-gray-50 transition-colors"
            >
              Manage Optional Fee Items
            </button>
          </div>
        </div>

        {/* Search */}
        <div className="px-4 py-3 border-b border-gray-200 bg-gray-50">
          <div className="relative max-w-xs">
            <Search className="absolute left-2.5 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search fee structures..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 text-sm border border-gray-300 rounded focus:outline-none focus:ring-1 focus:ring-school-primary-blue"
            />
          </div>
        </div>

        {/* Structures Grid */}
        <div className="p-4 grid grid-cols-1 gap-4">
          {structures.map((structure) => (
            <div
              key={structure.id}
              onClick={() => router.push(`/school/finance/fee-structures/${structure.id}`)}
              className="border border-gray-200 rounded-lg p-4 hover:shadow-md cursor-pointer transition-shadow"
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-base font-semibold text-gray-900">{structure.name}</h3>
                    {!structure.is_active && (
                      <span className="inline-flex px-2 py-0.5 text-xs font-medium rounded-full bg-red-100 text-red-800">
                        Inactive
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">{structure.curriculum_name}</p>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    router.push(`/school/finance/fee-structures/${structure.id}`);
                  }}
                  className="flex items-center gap-1 px-2.5 py-1 text-sm text-school-primary-blue border border-school-primary-blue rounded hover:bg-blue-50 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  View
                </button>
              </div>

              <div className="border-t border-gray-100 pt-3">
                <div className="grid grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500 text-xs">Academic Year</p>
                    <p className="font-medium text-gray-900">{structure.academic_year_name}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-xs">Classes</p>
                    <p className="font-medium text-gray-900">{structure.classes_count}</p>
                  </div>
                  <div>
                    <p className="text-gray-500 text-xs">Students</p>
                    <p className="font-medium text-gray-900">{structure.students_count}</p>
                  </div>
                </div>
              </div>

              {/* Academic Sessions */}
              {structure.sessions && structure.sessions.length > 0 && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center gap-2 mb-2">
                    <Calendar className="w-4 h-4 text-gray-400" />
                    <p className="text-xs font-medium text-gray-700">Academic Sessions</p>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {structure.sessions.map((session) => (
                      <div
                        key={session.id}
                        className="bg-blue-50 rounded px-2 py-1.5 text-center"
                      >
                        <p className="text-xs font-medium text-blue-900">{session.name}</p>
                        <p className="text-xs text-blue-600">
                          Starts: {new Date(session.start_date).toLocaleDateString()}
                        </p>
                        <p className="text-xs text-blue-600">
                          Ends: {new Date(session.end_date).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {structures.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sm text-gray-500">No fee structures found</p>
            <button
              onClick={() => router.push('/school/finance/fee-structures/create')}
              className="mt-3 text-sm text-school-primary-blue hover:underline"
            >
              Create your first fee structure
            </button>
          </div>
        )}
      </div>

      {/* Optional Fee Items Sidebar */}
      {structures.length > 0 && (
        <div className="mt-4 bg-blue-50 rounded-lg border border-blue-200 p-4">
          <h2 className="text-base font-semibold text-gray-900 mb-2">Optional Fee Items</h2>
          <p className="text-sm text-gray-600 mb-3">
            Manage global optional fees that can be applied to structures or individual students.
          </p>
          <button
            onClick={() => router.push('/school/finance/optional-fee-items')}
            className="text-sm text-school-primary-blue hover:underline"
          >
            Manage Optional Fee Items →
          </button>
        </div>
      )}
    </A4Container>
  );
}