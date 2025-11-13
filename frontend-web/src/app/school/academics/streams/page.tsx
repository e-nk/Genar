'use client';

import { useEffect, useState } from 'react';
import { Plus, GraduationCap, X, Trash2, Eye } from 'lucide-react';
import { api } from '@/lib/api';
import { toast } from 'sonner';

interface Stream {
  id: number;
  name: string;
  abbreviation: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export default function StreamsPage() {
  const [streams, setStreams] = useState<Stream[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingStream, setEditingStream] = useState<Stream | null>(null);
  const [formData, setFormData] = useState({ name: '', abbreviation: '' });
  const [saving, setSaving] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deletingStream, setDeletingStream] = useState<Stream | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    fetchStreams();
  }, []);

  const fetchStreams = async () => {
    try {
      const data = await api.get<{ streams: Stream[] }>('/api/school/academics/streams/');
      setStreams(data.streams);
    } catch (error) {
      toast.error('Failed to load streams');
    } finally {
      setLoading(false);
    }
  };

  const handleAddClick = () => {
    setEditingStream(null);
    setFormData({ name: '', abbreviation: '' });
    setShowForm(true);
  };

  const handleStreamClick = (stream: Stream) => {
    setEditingStream(stream);
    setFormData({ name: stream.name, abbreviation: stream.abbreviation });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      if (editingStream) {
        // Update stream
        await api.patch(`/api/school/academics/streams/${editingStream.id}/`, formData);
        toast.success('Stream updated successfully');
      } else {
        // Create stream
        await api.post('/api/school/academics/streams/create/', formData);
        toast.success('Stream created successfully');
      }

      setShowForm(false);
      setEditingStream(null);
      setFormData({ name: '', abbreviation: '' });
      fetchStreams();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || error?.message || 'Failed to save stream';
      toast.error(errorMessage);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = (stream: Stream) => {
    setDeletingStream(stream);
    setShowDeleteDialog(true);
    setShowForm(false);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingStream) return;

    setDeleting(true);
    try {
      await api.delete(`/api/school/academics/streams/${deletingStream.id}/`);
      toast.success('Stream deleted successfully');
      setShowDeleteDialog(false);
      setDeletingStream(null);
      fetchStreams();
    } catch (error: any) {
      const errorMessage = error?.response?.data?.error || 'Failed to delete stream';
      toast.error(errorMessage);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-school-primary-navy border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading streams...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-6 max-w-[1400px]">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Streams</h1>
            <p className="text-sm text-gray-600 mt-0.5">
              Manage classroom streams for organizing students
            </p>
          </div>
          <button
            onClick={handleAddClick}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
            style={{ backgroundColor: '#1E293B' }}
          >
            <Plus className="w-5 h-5" />
            Add Stream
          </button>
        </div>

        {/* Streams Table */}
        {streams.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
            <GraduationCap className="w-12 h-12 text-gray-400 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-gray-900 mb-1">No streams yet</h3>
            <p className="text-gray-600 mb-4">Get started by creating your first stream</p>
            <button
              onClick={handleAddClick}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity"
              style={{ backgroundColor: '#1E293B' }}
            >
              <Plus className="w-5 h-5" />
              Add Stream
            </button>
          </div>
        ) : (
          <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Name
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Abbreviation
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {streams.map((stream) => (
                  <tr
                    key={stream.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div
                          className="p-2 rounded-lg flex-shrink-0"
                          style={{ backgroundColor: '#D0E76A' }}
                        >
                          <GraduationCap className="w-4 h-4 text-gray-800" />
                        </div>
                        <span className="font-medium text-gray-900">{stream.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {stream.abbreviation}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleStreamClick(stream)}
                        className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
                        style={{ color: '#1E293B' }}
                      >
                        <Eye className="w-4 h-4" />
                        Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-in Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-end">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowForm(false)}
          ></div>

          <div className="relative bg-white h-full w-full max-w-md shadow-2xl overflow-y-auto">
            <form onSubmit={handleSubmit} className="h-full flex flex-col">
              {/* Header */}
              <div
                className="sticky top-0 px-5 py-4 flex items-center justify-between"
                style={{ backgroundColor: '#D0E76A' }}
              >
                <h2 className="text-lg font-semibold text-gray-900">
                  {editingStream ? 'Update Stream' : 'Add Stream'}
                </h2>
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="p-1 hover:bg-black/10 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5 text-gray-800" />
                </button>
              </div>

              {/* Form Content */}
              <div className="flex-1 p-5 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Stream Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g., A, B, C, A2, B2"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Enter the stream name (e.g., A, B, C, A2, B2)
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1.5">
                    Abbreviation <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.abbreviation}
                    onChange={(e) => setFormData({ ...formData, abbreviation: e.target.value })}
                    placeholder="e.g., A, B, C"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-school-primary-navy focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Short abbreviation for the stream
                  </p>
                </div>

                {/* Delete Button (only for editing) */}
                {editingStream && (
                  <div className="pt-6 border-t border-gray-200">
                    <button
                      type="button"
                      onClick={() => handleDeleteClick(editingStream)}
                      className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                      Delete Stream
                    </button>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="sticky bottom-0 px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-white font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                  style={{ backgroundColor: '#1E293B' }}
                >
                  {saving ? 'Saving...' : editingStream ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Dialog */}
      {showDeleteDialog && deletingStream && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={() => setShowDeleteDialog(false)}
          ></div>

          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md">
            <div className="p-5">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete Stream</h3>
              <p className="text-gray-600">
                Are you sure you want to delete the stream "{deletingStream.name}"? This action cannot be undone.
              </p>
            </div>

            <div className="px-5 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
              <button
                onClick={() => setShowDeleteDialog(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
                disabled={deleting}
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
