'use client';

import { ShoppingCart } from 'lucide-react';

export default function ExpensesPage() {
  return (
    <div className="p-6">
      <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
        <ShoppingCart className="w-12 h-12 text-gray-300 mx-auto mb-4" />
        <h2 className="text-lg font-medium text-gray-900 mb-2">Expenses / Cash Purchases</h2>
        <p className="text-sm text-gray-500">
          Record and manage expenses and cash purchases.
        </p>
      </div>
    </div>
  );
}
