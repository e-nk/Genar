'use client';

import { Calendar } from 'lucide-react';

export default function ReportingPeriodsPage() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
        <h1 className="text-xl font-bold text-gray-900">Reporting Periods</h1>
      </div>

      {/* Content Placeholder */}
      <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
        <Calendar className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h2 className="text-lg font-medium text-gray-900 mb-2">Financial Reporting Periods</h2>
        <p className="text-sm text-gray-500">
          Define and manage financial reporting periods for your organization.
        </p>
      </div>
    </div>
  );
}
