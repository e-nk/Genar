'use client';

import { FileX } from 'lucide-react';

export default function CreditNotesPage() {
  return (
    <div className="p-6">
      <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
        <FileX className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h2 className="text-lg font-medium text-gray-900 mb-2">Credit Notes</h2>
        <p className="text-sm text-gray-500">
          Create and manage credit notes for refunds and adjustments.
        </p>
      </div>
    </div>
  );
}
