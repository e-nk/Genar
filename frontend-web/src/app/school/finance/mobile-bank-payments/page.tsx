'use client';

import { Smartphone } from 'lucide-react';

export default function MobileBankPaymentsPage() {
  return (
    <div className="p-6">
      <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
        <Smartphone className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h2 className="text-lg font-medium text-gray-900 mb-2">Mobile Money & Bank Payments</h2>
        <p className="text-sm text-gray-500">
          View and manage mobile money and bank payment transactions.
        </p>
      </div>
    </div>
  );
}
