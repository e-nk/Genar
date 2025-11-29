'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { Plus, ChevronRight, FileText, SquarePen, X, Search, Check } from 'lucide-react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { financeService, FeeStructure, OptionalFeeItem } from '@/lib/financeService';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';

const PAGE_SIZE = 30;

interface AcademicYear {
  id: number;
  name: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
  is_active: boolean;
  curriculum: number;
  curriculum_name: string;
}

interface Class {
  id: number;
  name: string;
  code: string;
  curriculum: number;
  curriculum_name: string;
  level_name: string;
}

export default function FeeStructuresPage() {
  const router = useRouter();
  const [structures, setStructures] = useState<FeeStructure[]>([]);
  const [optionalItems, setOptionalItems] = useState<OptionalFeeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Add Fee Structure Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [academicYears, setAcademicYears] = useState<AcademicYear[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [selectedYear, setSelectedYear] = useState<AcademicYear | null>(null);
  const [structureName, setStructureName] = useState('');
  const [selectedClasses, setSelectedClasses] = useState<number[]>([]);

  // Search states
  const [yearSearch, setYearSearch] = useState('');
  const [classSearch, setClassSearch] = useState('');
  const [showYearDropdown, setShowYearDropdown] = useState(false);

  // Refs for dropdowns
  const yearDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  // Close year dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (yearDropdownRef.current && !yearDropdownRef.current.contains(event.target as Node)) {
        setShowYearDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      const [structuresData, optionalData] = await Promise.all([
        financeService.getFeeStructures({}),
        financeService.getOptionalFeeItems({ is_active: true })
      ]);

      const initialStructures = structuresData.slice(0, PAGE_SIZE);
      setStructures(initialStructures);
      setHasMore(structuresData.length > PAGE_SIZE);
      setOptionalItems(optionalData);
    } catch (error) {
      toast.error('Failed to load fee structures');
    } finally {
      setLoading(false);
    }
  };

  const fetchModalData = async () => {
    try {
      const [yearsData, classesData] = await Promise.all([
        api.get<{ academic_years: AcademicYear[] }>('/api/school/academics/academic-years'),
        api.get<{ classes: Class[] }>('/api/school/academics/classrooms'),
      ]);

      setAcademicYears(yearsData.academic_years || []);
      setClasses(classesData.classes || []);

      // Auto-select current academic year
      const currentYear = yearsData.academic_years.find(y => y.is_current);
      if (currentYear) {
        setSelectedYear(currentYear);
      }
    } catch (error) {
      toast.error('Failed to load data');
    }
  };

  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;

    try {
      setLoadingMore(true);
      const data = await financeService.getFeeStructures({});
      const nextPage = page + 1;
      const start = (nextPage - 1) * PAGE_SIZE;
      const end = nextPage * PAGE_SIZE;
      const newStructures = data.slice(start, end);

      if (newStructures.length > 0) {
        setStructures(prev => [...prev, ...newStructures]);
        setPage(nextPage);
        setHasMore(end < data.length);
      } else {
        setHasMore(false);
      }
    } catch (error) {
      console.error('Failed to load more structures');
    } finally {
      setLoadingMore(false);
    }
  }, [loadingMore, hasMore, page]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    if (loading) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          loadMore();
        }
      },
      { threshold: 0.1 }
    );

    if (loadMoreRef.current) {
      observerRef.current.observe(loadMoreRef.current);
    }

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [loading, hasMore, loadingMore, loadMore]);

  const formatCurrency = (amount: string) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(parseFloat(amount));
  };

  const handleOpenAddModal = () => {
    setShowAddModal(true);
    setSelectedYear(null);
    setStructureName('');
    setSelectedClasses([]);
    setYearSearch('');
    setClassSearch('');
    fetchModalData();
  };

  const handleCloseModal = () => {
    setShowAddModal(false);
    setSelectedYear(null);
    setStructureName('');
    setSelectedClasses([]);
    setYearSearch('');
    setClassSearch('');
  };

  const handleClassToggle = (classId: number) => {
    if (selectedClasses.includes(classId)) {
      setSelectedClasses(selectedClasses.filter(id => id !== classId));
    } else {
      setSelectedClasses([...selectedClasses, classId]);
    }
  };

  const handleSubmit = async () => {
    if (!selectedYear) {
      toast.error('Please select an academic year');
      return;
    }

    if (!structureName.trim()) {
      toast.error('Please enter a structure name');
      return;
    }

    if (selectedClasses.length === 0) {
      toast.error('Please select at least one classroom');
      return;
    }

    try {
      setSubmitting(true);

      // Combine academic year name with structure name
      const fullName = `${selectedYear.name} ${structureName}`.trim();

      const structure = await financeService.createFeeStructure({
        name: fullName,
        academic_year: selectedYear.id,
        curriculum: selectedYear.curriculum,
        classes: selectedClasses,
        is_active: true,
      });

      toast.success('Fee structure created successfully');
      handleCloseModal();
      router.push(`/school/finance/fee-structures/${structure.id}`);
    } catch (error: any) {
      toast.error(error.message || 'Failed to create fee structure');
    } finally {
      setSubmitting(false);
    }
  };

  // Filter academic years based on search
  const filteredYears = (academicYears || []).filter(year =>
    year.name.toLowerCase().includes(yearSearch.toLowerCase())
  );

  // Filter classes based on search and selected academic year's curriculum
  const filteredClasses = (classes || []).filter(cls => {
    // First filter by curriculum if an academic year is selected and has curriculum info
    if (selectedYear?.curriculum_name && cls.curriculum_name !== selectedYear.curriculum_name) {
      return false;
    }
    // Then filter by search
    return cls.name.toLowerCase().includes(classSearch.toLowerCase()) ||
      cls.code.toLowerCase().includes(classSearch.toLowerCase());
  });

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

  return (
    <A4Container>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold text-gray-900">
            Fee Structures ({structures.length})
          </h1>
          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenAddModal}
              className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
            >
              <Plus className="w-4 h-4" />
              Add Fee Structure
            </button>
            <button
              onClick={() => router.push('/school/finance/optional-fee-items')}
              className="inline-flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors text-sm bg-white"
            >
              <SquarePen className="w-4 h-4" />
              Manage Optional Fee Items
            </button>
          </div>
        </div>

        {/* Main Content */}
        <div className="flex gap-6">
          {/* Left - Fee Structures List */}
          <div className="flex-1">
            {structures.length === 0 ? (
              <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
                <FileText className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-gray-900 mb-2">No Fee Structures Found</h3>
                <p className="text-gray-600 mb-6">Get started by creating your first fee structure</p>
                <button
                  onClick={handleOpenAddModal}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-school-primary-navy text-white rounded-lg hover:opacity-90 transition-opacity text-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Fee Structure
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {structures.map((structure) => (
                  <div
                    key={structure.id}
                    onClick={() => router.push(`/school/finance/fee-structures/${structure.id}`)}
                    className="bg-white rounded-lg border border-gray-200 p-4 hover:border-[#D0E76A] hover:bg-[#D0E76A]/5 cursor-pointer transition-all group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-[#D0E76A]/20 rounded-lg group-hover:bg-[#D0E76A]/40 transition-colors">
                          <FileText className="w-5 h-5 text-gray-700" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-gray-900">{structure.name}</h3>
                          <p className="text-xs text-gray-500">{structure.curriculum_name}</p>
                        </div>
                      </div>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          router.push(`/school/finance/fee-structures/${structure.id}`);
                        }}
                        className="text-school-primary-navy hover:text-school-primary-navy/80 text-sm font-medium inline-flex items-center gap-1"
                      >
                        View <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}

                {/* Load more trigger */}
                {hasMore && (
                  <div ref={loadMoreRef} className="py-4 text-center">
                    {loadingMore ? (
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-5 h-5 border-2 border-school-primary-navy border-t-transparent rounded-full animate-spin" />
                        <span className="text-sm text-gray-600">Loading more...</span>
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">Scroll for more</span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right Sidebar - Optional Fee Items */}
          <div className="w-80 flex-shrink-0">
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden sticky top-4">
              {/* Header with green background */}
              <div className="bg-[#D0E76A] px-4 py-3">
                <h3 className="text-sm font-semibold text-gray-900">Optional Fee Items</h3>
              </div>

              <div className="p-4">
                {optionalItems.length === 0 ? (
                  <div className="text-center py-2">
                    <p className="text-sm text-gray-500">No optional fee items</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[400px] overflow-y-auto">
                    {optionalItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between py-2 px-3 bg-gray-50 rounded-lg"
                      >
                        <div>
                          <p className="text-sm font-medium text-gray-900">{item.name}</p>
                          <p className="text-xs text-gray-500">
                            {formatCurrency(item.default_amount)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-3 pt-3 border-t border-gray-200">
                  <button
                    onClick={() => router.push('/school/finance/optional-fee-items')}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-school-primary-navy hover:text-school-primary-navy/80 transition-colors"
                  >
                    <SquarePen className="w-4 h-4" />
                    Manage Optional Fee Items
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Fee Structure Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-lg overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-[#D0E76A]">
              <h2 className="text-lg font-semibold text-gray-900">Add Fee Structure</h2>
              <button
                onClick={handleCloseModal}
                className="p-1 hover:bg-white/50 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-700" />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-5">
              {/* Academic Year Select with Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Academic Year *
                </label>
                <div className="relative" ref={yearDropdownRef}>
                  <div
                    onClick={() => setShowYearDropdown(!showYearDropdown)}
                    className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg cursor-pointer flex items-center justify-between bg-white"
                  >
                    <span className={selectedYear ? 'text-gray-900' : 'text-gray-400'}>
                      {selectedYear ? `${selectedYear.name}${selectedYear.is_current ? ' (Current)' : ''}` : 'Select academic year'}
                    </span>
                    <ChevronRight className={`w-4 h-4 text-gray-400 transition-transform ${showYearDropdown ? 'rotate-90' : ''}`} />
                  </div>

                  {showYearDropdown && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg">
                      <div className="p-2 border-b border-gray-100">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                          <input
                            type="text"
                            value={yearSearch}
                            onChange={(e) => setYearSearch(e.target.value)}
                            placeholder="Search academic years..."
                            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                            onClick={(e) => e.stopPropagation()}
                          />
                        </div>
                      </div>
                      <div className="max-h-48 overflow-y-auto">
                        {filteredYears.length === 0 ? (
                          <p className="px-3 py-2 text-sm text-gray-500">No academic years found</p>
                        ) : (
                          filteredYears.map((year) => (
                            <div
                              key={year.id}
                              onClick={() => {
                                // Clear selected classes if curriculum changes
                                if (selectedYear?.curriculum_name !== year.curriculum_name) {
                                  setSelectedClasses([]);
                                }
                                setSelectedYear(year);
                                setShowYearDropdown(false);
                                setYearSearch('');
                              }}
                              className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-50 flex items-center justify-between ${
                                selectedYear?.id === year.id ? 'bg-[#D0E76A]/20' : ''
                              }`}
                            >
                              <span>
                                {year.name} {year.is_current && <span className="text-xs text-gray-500">(Current)</span>}
                              </span>
                              {selectedYear?.id === year.id && <Check className="w-4 h-4 text-green-600" />}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Structure Name */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Name *
                </label>
                <input
                  type="text"
                  value={structureName}
                  onChange={(e) => setStructureName(e.target.value)}
                  placeholder="e.g., Grade 9, Form 1"
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                />
              </div>

              {/* Classrooms Selection with Search */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Classrooms * <span className="text-gray-400 font-normal">({selectedClasses.length} selected)</span>
                </label>
                <div className="border border-gray-300 rounded-lg overflow-hidden">
                  {/* Search Input */}
                  <div className="p-2 border-b border-gray-200 bg-gray-50">
                    <div className="relative">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                      <input
                        type="text"
                        value={classSearch}
                        onChange={(e) => setClassSearch(e.target.value)}
                        placeholder="Search classrooms..."
                        className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-school-primary-navy"
                      />
                    </div>
                  </div>

                  {/* Classes List */}
                  <div className="max-h-48 overflow-y-auto p-2">
                    {filteredClasses.length === 0 ? (
                      <p className="px-3 py-4 text-sm text-gray-500 text-center">No classrooms found</p>
                    ) : (
                      <div className="space-y-1">
                        {filteredClasses.map((cls) => (
                          <label
                            key={cls.id}
                            className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${
                              selectedClasses.includes(cls.id)
                                ? 'bg-[#D0E76A]/20 border border-[#D0E76A]'
                                : 'hover:bg-gray-50 border border-transparent'
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={selectedClasses.includes(cls.id)}
                              onChange={() => handleClassToggle(cls.id)}
                              className="w-4 h-4 text-school-primary-navy focus:ring-school-primary-navy border-gray-300 rounded"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900">{cls.name}</p>
                              <p className="text-xs text-gray-500">{cls.code} • {cls.curriculum_name}</p>
                            </div>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
              <button
                onClick={handleCloseModal}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSubmit}
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-white bg-school-primary-navy rounded-lg hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {submitting ? 'Creating...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </A4Container>
  );
}
