'use client';

import { useState, useEffect } from 'react';
import { X, Loader2 } from 'lucide-react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import SearchableSelect from '@/components/SearchableSelect';
import { toast } from 'sonner';

interface Parent {
  id: number;
  full_name: string;
  phone_number: string;
  email: string;
}

interface LinkParentModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentId: number;
  onSuccess: () => void;
}

export default function LinkParentModal({
  isOpen,
  onClose,
  studentId,
  onSuccess,
}: LinkParentModalProps) {
  const [parents, setParents] = useState<Parent[]>([]);
  const [loadingParents, setLoadingParents] = useState(false);

  const [formData, setFormData] = useState({
    parent_id: null as number | null,
    relationship: '',
    is_emergency_contact: false,
    is_notifiable: true,
  });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      fetchParents();
    }
  }, [isOpen]);

  const fetchParents = async () => {
    setLoadingParents(true);
    try {
      const data = await api.get<{ parents: Parent[] }>('/api/school/parents/');
      setParents(data.parents || []);
    } catch (error) {
      toast.error('Failed to load parents');
    } finally {
      setLoadingParents(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required fields
    if (!formData.parent_id || !formData.relationship) {
      toast.error('Please select parent and relationship');
      return;
    }

    setSubmitting(true);

    try {
      await api.post(`/api/school/parents/students/${studentId}/parents/link/`, formData);

      toast.success('Parent linked successfully');
      onSuccess();
      onClose();

      // Reset form
      setFormData({
        parent_id: null,
        relationship: '',
        is_emergency_contact: false,
        is_notifiable: true,
      });
    } catch (error: any) {
      toast.error(error.message || 'Failed to link parent');
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => !submitting && onClose()}
      ></div>

      <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div
          className="px-5 py-4 flex items-center justify-between"
          style={{ backgroundColor: '#D0E76A' }}
        >
          <h2 className="text-lg font-semibold text-gray-900">Link Parent</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1 hover:bg-black/10 rounded-lg transition-colors"
            disabled={submitting}
          >
            <X className="w-5 h-5 text-gray-800" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit}>
          <div className="p-6 space-y-4">
            <div>
              <Label className="mb-2">
                Relationship <span className="text-red-500">*</span>
              </Label>
              <Select
                value={formData.relationship}
                onValueChange={(value) => setFormData({ ...formData, relationship: value })}
                disabled={submitting}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select relationship..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="parent">Parent</SelectItem>
                  <SelectItem value="guardian">Guardian</SelectItem>
                  <SelectItem value="father">Father</SelectItem>
                  <SelectItem value="mother">Mother</SelectItem>
                  <SelectItem value="sibling">Sibling</SelectItem>
                  <SelectItem value="sponsor">Sponsor</SelectItem>
                  <SelectItem value="relative">Relative</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="mb-2">
                Select Parent <span className="text-red-500">*</span>
              </Label>
              {loadingParents ? (
                <div className="flex items-center justify-center py-3 text-sm text-gray-500">
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Loading parents...
                </div>
              ) : (
                <SearchableSelect
                  options={parents.map((p) => ({
                    value: p.id,
                    label: `${p.full_name} - ${p.phone_number}`,
                  }))}
                  value={formData.parent_id}
                  onChange={(value) => setFormData({ ...formData, parent_id: value as number })}
                  placeholder="Search for a parent..."
                  disabled={submitting}
                />
              )}
            </div>

            <div className="space-y-3 pt-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_emergency_contact}
                  onChange={(e) => setFormData({ ...formData, is_emergency_contact: e.target.checked })}
                  disabled={submitting}
                  className="w-4 h-4 rounded border-gray-300"
                />
                <span className="text-sm text-gray-700">Emergency Contact</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_notifiable}
                  onChange={(e) => setFormData({ ...formData, is_notifiable: e.target.checked })}
                  disabled={submitting}
                  className="w-4 h-4 rounded border-gray-300"
                />
                <span className="text-sm text-gray-700">Notifiable</span>
              </label>
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || loadingParents}
              className="bg-school-primary-navy hover:bg-school-primary-navy/90 text-white"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Linking...
                </>
              ) : (
                'Link Parent'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
