'use client';

import { CreditCard } from 'lucide-react';

export default function SubscriptionSettingsPage() {
  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="bg-[#D0E76A] rounded-lg border border-gray-200 py-3 px-6">
        <h1 className="text-xl font-bold text-gray-900">Subscription Settings</h1>
      </div>

      {/* Content Placeholder */}
      <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
        <CreditCard className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h2 className="text-lg font-medium text-gray-900 mb-2">Subscription Management</h2>
        <p className="text-sm text-gray-500">
          Manage subscription plans and billing settings for your organization.
        </p>
      </div>
    </div>
  );
}
