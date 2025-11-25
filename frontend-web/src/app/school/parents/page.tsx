'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Users, Search, Phone, Mail, Eye, Trash2, Download, MessageSquare, ChevronDown, Zap, GitBranch, X, Loader2, AlertTriangle } from 'lucide-react';
import { api } from '@/lib/api';
import A4Container from '@/components/A4Container';
import { toast } from 'sonner';
import { useConfirm } from '@/components/ui/confirm-dialog';

interface Parent {
  id: number;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  gender: string;
  email: string;
  phone_number: string;
  occupation: string;
  children_count: number;
  profile_picture: string | null;
  religion?: string;
  status?: string;
  account_balance?: number;
}

interface Branch {
  id: number;
  name: string;
}

export default function ParentsPage() {
  const router = useRouter();
  const confirm = useConfirm();
  const [parents, setParents] = useState<Parent[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Selection state
  const [selectedParents, setSelectedParents] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);

  // Modals
  const [showExportModal, setShowExportModal] = useState(false);
  const [showCrossBranchModal, setShowCrossBranchModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showBatchMenu, setShowBatchMenu] = useState(false);

  // Data for dropdowns
  const [branches, setBranches] = useState<Branch[]>([]);

  // Batch action states
  const [targetBranch, setTargetBranch] = useState<number | null>(null);
  const [exporting, setExporting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchParents();
    fetchBranches();
  }, []);

  useEffect(() => {
    setSelectAll(selectedParents.length === parents.length && parents.length > 0);
  }, [selectedParents, parents]);

  const fetchParents = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append('search', searchQuery);

      const data = await api.get<{ parents: Parent[]; count: number }>(
        `/api/school/parents?${params.toString()}`
      );
      setParents(data.parents);
    } catch (error) {
      toast.error('Failed to load parents');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (parent: Parent) => {
    if (parent.children_count > 0) {
      toast.error('Cannot delete parent with linked children. Unlink children first.');
      return;
    }

    const confirmed = await confirm({
      title: 'Delete Parent',
      message: `Are you sure you want to delete ${parent.full_name}?`,
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (!confirmed) return;

    try {
      await api.delete(`/api/school/parents/${parent.id}`);
      toast.success('Parent deleted successfully');
      fetchParents();
    } catch (error) {
      toast.error('Failed to delete parent');
    }
  };

  const fetchBranches = async () => {
    try {
      const data = await api.get<{ branches: Branch[] }>('/api/school/branches');
      setBranches(data.branches || []);
    } catch (error) {
      console.error('Failed to load branches');
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchParents();
  };

  const toggleSelectAll = () => {
    if (selectAll) {
      setSelectedParents([]);
    } else {
      setSelectedParents(parents.map(p => p.id));
    }
  };

  const toggleParentSelection = (parentId: number) => {
    if (selectedParents.includes(parentId)) {
      setSelectedParents(selectedParents.filter(id => id !== parentId));
    } else {
      setSelectedParents([...selectedParents, parentId]);
    }
  };

  const handleExport = async () => {
    try {
      setExporting(true);

      const data = await api.get<{ parents: Parent[] }>('/api/school/parents');

      if (!data.parents || data.parents.length === 0) {
        toast.error('No records to export');
        setExporting(false);
        return;
      }

      // Create CSV content
      const headers = ['Name', 'Gender', 'Religion', 'Phone', 'Email', 'Status', 'Balance', 'Number of Children'];
      const rows = data.parents.map(p => [
        p.full_name,
        p.gender || '',
        p.religion || '',
        p.phone_number || '',
        p.email || '',
        p.status || '',
        p.account_balance?.toString() || '0',
        p.children_count.toString(),
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
      ].join('\n');

      // Download CSV
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `parents_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      toast.success(`Exported ${data.parents.length} parent(s)`);
      setShowExportModal(false);
    } catch (error) {
      toast.error('Failed to export parents');
    } finally {
      setExporting(false);
    }
  };

  const handleSendLoginMail = async () => {
    if (selectedParents.length === 0) {
      toast.error('Please select at least one parent');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post('/api/school/parents/send-login-mail/', {
        parent_ids: selectedParents,
      });

      toast.success(response.message || 'Login mails sent successfully');
      setSelectedParents([]);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to send login mails');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCrossBranchAssign = async () => {
    if (!targetBranch) {
      toast.error('Please select a target branch');
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.post('/api/school/parents/cross-branch-assign/', {
        parent_ids: selectedParents,
        target_branch: targetBranch,
      });

      toast.success(response.message || 'Parents assigned to new branch successfully');
      setShowCrossBranchModal(false);
      setTargetBranch(null);
      setSelectedParents([]);
      fetchParents();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to assign parents to new branch');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteSelected = () => {
    if (selectedParents.length === 0) {
      toast.error('Please select at least one parent');
      return;
    }
    toast.warning('This action cannot be undone');
    setShowDeleteModal(true);
  };

  const handleDeleteConfirm = async () => {
    setDeleting(true);
    try {
      await api.post('/api/school/parents/batch-delete/', {
        parent_ids: selectedParents,
      });

      toast.success('Parents deleted successfully');
      setShowDeleteModal(false);
      setSelectedParents([]);
      fetchParents();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Failed to delete parents');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <A4Container>
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading parents...</p>
          </div>
        </div>
      </A4Container>
    );
  }

  return (
    <>
      <A4Container>
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Parents / Guardians</h1>
              <p className="text-sm text-gray-600 mt-0.5">
                {parents.length} parent{parents.length !== 1 ? 's' : ''} registered
              </p>
            </div>
            <div className="flex items-center gap-2">
              {/* Batch Actions - show when parents are selected */}
              {selectedParents.length > 0 && (
                <div className="relative">
                  <button
                    onClick={() => setShowBatchMenu(!showBatchMenu)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 text-white font-medium hover:bg-red-700 transition-colors text-sm"
                  >
                    <Zap className="w-4 h-4" />
                    Batch Action ({selectedParents.length})
                    <ChevronDown className="w-4 h-4" />
                  </button>

                  {/* Dropdown Menu */}
                  {showBatchMenu && (
                    <div className="absolute right-0 mt-2 w-64 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
                      <div className="p-2">
                        <button
                          onClick={() => {
                            handleSendLoginMail();
                            setShowBatchMenu(false);
                          }}
                          disabled={submitting}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left disabled:opacity-50"
                        >
                          <Mail className="w-4 h-4" />
                          <span>Send Login Mail</span>
                        </button>
                        <button
                          onClick={() => {
                            setShowCrossBranchModal(true);
                            setShowBatchMenu(false);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors text-left"
                        >
                          <GitBranch className="w-4 h-4" />
                          <span>Assign Across Branch</span>
                        </button>
                        <button
                          onClick={() => {
                            handleDeleteSelected();
                            setShowBatchMenu(false);
                          }}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-red-50 transition-colors text-left text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Delete Selected</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <button
                onClick={() => {/* SMS functionality will be implemented */}}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-colors"
              >
                <MessageSquare className="w-4 h-4" />
                SMS
              </button>

              <button
                onClick={() => setShowExportModal(true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 bg-white hover:bg-gray-50 transition-colors"
              >
                <Download className="w-4 h-4" />
                Download
              </button>

              <button
                onClick={() => router.push('/school/parents/create')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#1E293B' }}
              >
                <Plus className="w-4 h-4" />
                Add Parent
              </button>
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search by name or phone number..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch(e)}
              className="w-full pl-10 px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
            />
          </div>

          {/* Parents List */}
          {parents.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
              <div
                className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4"
                style={{ backgroundColor: '#D0E76A' }}
              >
                <Users className="w-8 h-8 text-gray-800" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">No Parents Found</h3>
              <p className="text-gray-600 mb-6 max-w-md mx-auto">
                {searchQuery
                  ? 'No parents match your search. Try different keywords.'
                  : 'Get started by adding your first parent or guardian'}
              </p>
              {!searchQuery && (
                <button
                  onClick={() => router.push('/school/parents/create')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  <Plus className="w-4 h-4" />
                  Add Your First Parent
                </button>
              )}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead style={{ backgroundColor: '#D0E76A' }}>
                    <tr>
                      <th className="px-4 py-3 text-left">
                        <input
                          type="checkbox"
                          checked={selectAll}
                          onChange={toggleSelectAll}
                          className="w-4 h-4 rounded border-gray-300 cursor-pointer"
                        />
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Parent
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Balances
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Gender
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Phone
                      </th>
                      <th className="text-left px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="text-center px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Children
                      </th>
                      <th className="text-right px-4 py-3 text-xs font-medium text-gray-700 uppercase tracking-wider">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {parents.map((parent) => (
                      <tr
                        key={parent.id}
                        className={`hover:bg-gray-50 transition-colors ${
                          selectedParents.includes(parent.id) ? 'bg-blue-50' : ''
                        }`}
                      >
                        <td className="px-4 py-3">
                          <input
                            type="checkbox"
                            checked={selectedParents.includes(parent.id)}
                            onChange={() => toggleParentSelection(parent.id)}
                            onClick={(e) => e.stopPropagation()}
                            className="w-4 h-4 rounded border-gray-300 cursor-pointer"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0" style={{ backgroundColor: '#1E293B' }}>
                              {parent.first_name[0]}{parent.last_name[0]}
                            </div>
                            <p className="text-sm font-medium text-gray-900">{parent.full_name}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-sm font-medium ${(parent.account_balance || 0) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                            KES {(parent.account_balance || 0).toLocaleString()}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-gray-900 capitalize">{parent.gender}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-gray-900">{parent.phone_number || '-'}</span>
                        </td>
                        <td className="px-4 py-3">
                          <span className="text-sm text-gray-600">{parent.email || '-'}</span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-flex items-center px-2.5 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                            {parent.children_count} {parent.children_count === 1 ? 'child' : 'children'}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => router.push(`/school/parents/${parent.id}`)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium rounded-lg hover:bg-gray-100 transition-colors"
                              style={{ color: '#1E293B' }}
                            >
                              <Eye className="w-4 h-4" />
                              View
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </A4Container>

      {/* Export Modal */}
      {showExportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !exporting && setShowExportModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Exports</h2>
              <button
                type="button"
                onClick={() => !exporting && setShowExportModal(false)}
                disabled={exporting}
                className="p-1 hover:bg-lime-200 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <p className="text-sm text-gray-700 mb-6">Download all parents</p>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  disabled={exporting}
                  className="flex-1 px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExport}
                  disabled={exporting}
                  className="flex-1 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  {exporting ? (
                    <>
                      <Loader2 className="inline-block w-4 h-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    'Submit'
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cross-Branch Assign Modal */}
      {showCrossBranchModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !submitting && setShowCrossBranchModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-xl overflow-hidden flex flex-col">
            {/* Header */}
            <div
              className="px-4 py-3 flex items-center justify-between"
              style={{ backgroundColor: '#D0E76A' }}
            >
              <h2 className="text-base font-semibold text-gray-900">Cross-Branch Assign</h2>
              <button
                type="button"
                onClick={() => !submitting && setShowCrossBranchModal(false)}
                disabled={submitting}
                className="p-1 hover:bg-lime-200 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-6">
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Target Branch <span className="text-red-500">*</span>
                </label>
                <select
                  value={targetBranch?.toString() || ''}
                  onChange={(e) => setTargetBranch(e.target.value ? parseInt(e.target.value) : null)}
                  className="w-full px-2.5 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-lime-500"
                >
                  <option value="">Select target branch...</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowCrossBranchModal(false)}
                disabled={submitting}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCrossBranchAssign}
                disabled={submitting}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                style={{ backgroundColor: '#1E293B' }}
              >
                {submitting ? (
                  <>
                    <Loader2 className="inline-block w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  'Submit'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => !deleting && setShowDeleteModal(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-4 py-3 flex items-center justify-between bg-red-50 border-b border-red-100">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-red-100 rounded-lg">
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                </div>
                <h2 className="text-base font-semibold text-gray-900">Delete Parents?</h2>
              </div>
              <button
                type="button"
                onClick={() => !deleting && setShowDeleteModal(false)}
                disabled={deleting}
                className="p-1 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
              >
                <X className="w-4 h-4 text-gray-800" />
              </button>
            </div>

            {/* Content */}
            <div className="p-4 space-y-3">
              <p className="text-sm text-gray-700">
                You are about to delete <strong>{selectedParents.length}</strong> parent{selectedParents.length !== 1 ? 's' : ''}. This action will:
              </p>
              <ul className="list-disc list-inside space-y-1 text-sm text-gray-600 pl-2">
                <li>Remove selected parents from the system</li>
                <li>Affect all data associated with these parents</li>
              </ul>
              <div className="bg-red-50 border border-red-200 rounded-lg p-3">
                <p className="text-sm font-semibold text-red-900">
                  This action cannot be undone. Are you sure you want to proceed?
                </p>
              </div>
            </div>

            {/* Footer */}
            <div className="px-4 py-3 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDeleteModal(false)}
                disabled={deleting}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50 bg-red-600"
              >
                {deleting ? (
                  <>
                    <Loader2 className="inline-block w-4 h-4 mr-2 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="inline-block w-4 h-4 mr-2" />
                    Yes, Delete
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
		</>
	);
}