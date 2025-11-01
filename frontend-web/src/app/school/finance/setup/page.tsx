'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { financeService, Currency } from '@/lib/financeService';

export default function FinanceSetupPage() {
  const router = useRouter();
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [currentStep, setCurrentStep] = useState(1);
  const [formData, setFormData] = useState({
    currency: '',
    invoice_prefix: 'IN',
    receipt_prefix: 'RC',
  });

  useEffect(() => {
    checkSetupStatus();
  }, []);

  const checkSetupStatus = async () => {
    try {
      setLoading(true);
      // Check if already set up
      const isSetup = await financeService.checkFinanceSetup();
      if (isSetup) {
        // Already set up, redirect to finance home
        router.push('/school/finance');
        return;
      }

      // Load currencies
      const currenciesData = await financeService.getCurrencies();
      setCurrencies(currenciesData);
    } catch (error) {
      toast.error('Failed to load setup data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.currency) {
      toast.error('Please select a currency');
      return;
    }

    if (!formData.invoice_prefix.trim() || !formData.receipt_prefix.trim()) {
      toast.error('Invoice and receipt prefixes are required');
      return;
    }

    try {
      setSubmitting(true);
      await financeService.createFinanceSettings({
        currency: parseInt(formData.currency),
        invoice_prefix: formData.invoice_prefix,
        receipt_prefix: formData.receipt_prefix,
      });

      toast.success('Finance setup completed successfully!');
      router.push('/school/finance');
    } catch (error: any) {
      toast.error(error.message || 'Failed to complete setup');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-12 h-12 animate-spin text-school-primary-blue mx-auto mb-4" />
          <p className="text-gray-600">Loading setup...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto">
      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Finance Module Setup
        </h1>
        <p className="text-gray-600">
          Let's configure your finance settings to get started
        </p>
      </div>

      {/* Progress Steps */}
      <div className="flex items-center justify-center mb-12">
        <div className="flex items-center">
          <div
            className={`flex items-center justify-center w-10 h-10 rounded-full ${
              currentStep >= 1
                ? 'bg-school-primary-blue text-white'
                : 'bg-gray-200 text-gray-600'
            }`}
          >
            {currentStep > 1 ? <CheckCircle2 className="w-6 h-6" /> : '1'}
          </div>
          <div className="w-24 h-1 bg-gray-200 mx-2" />
          <div
            className={`flex items-center justify-center w-10 h-10 rounded-full ${
              currentStep >= 2
                ? 'bg-school-primary-blue text-white'
                : 'bg-gray-200 text-gray-600'
            }`}
          >
            2
          </div>
        </div>
      </div>

      {/* Setup Form */}
      <div className="bg-white rounded-lg border border-gray-200 p-8">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Currency Selection */}
          {currentStep === 1 && (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-3">
                  Select Branch Currency *
                </label>
                <p className="text-sm text-gray-500 mb-4">
                  Choose the currency your branch will use for all financial transactions.
                  This cannot be changed later.
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {currencies
                    .filter((curr) => curr.is_active)
                    .map((currency) => (
                      <label
                        key={currency.id}
                        className={`relative flex items-center p-4 border-2 rounded-lg cursor-pointer transition-all ${
                          formData.currency === currency.id.toString()
                            ? 'border-school-primary-blue bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="currency"
                          value={currency.id}
                          checked={formData.currency === currency.id.toString()}
                          onChange={(e) =>
                            setFormData({ ...formData, currency: e.target.value })
                          }
                          className="sr-only"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-3">
                            <span className="text-2xl">{currency.symbol}</span>
                            <div>
                              <p className="font-semibold text-gray-900">
                                {currency.code}
                              </p>
                              <p className="text-sm text-gray-500">{currency.name}</p>
                            </div>
                          </div>
                        </div>
                        {formData.currency === currency.id.toString() && (
                          <CheckCircle2 className="w-6 h-6 text-school-primary-blue" />
                        )}
                      </label>
                    ))}
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setCurrentStep(2)}
                  disabled={!formData.currency}
                  className="px-6 py-2 bg-school-primary-blue text-white rounded-lg hover:bg-school-primary-violet transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Continue
                </button>
              </div>
            </>
          )}

          {/* Step 2: Document Prefixes */}
          {currentStep === 2 && (
            <>
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  Document Numbering
                </h3>
                <p className="text-sm text-gray-500 mb-6">
                  Set prefixes for your invoices and receipts. These will be used to
                  generate document reference numbers.
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Invoice Prefix *
                    </label>
                    <input
                      type="text"
                      value={formData.invoice_prefix}
                      onChange={(e) =>
                        setFormData({ ...formData, invoice_prefix: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                      placeholder="e.g., IN"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Example: {formData.invoice_prefix}-10001
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Receipt Prefix *
                    </label>
                    <input
                      type="text"
                      value={formData.receipt_prefix}
                      onChange={(e) =>
                        setFormData({ ...formData, receipt_prefix: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-school-primary-blue"
                      placeholder="e.g., RC"
                      required
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Example: {formData.receipt_prefix}-20001
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setCurrentStep(1)}
                  className="flex-1 px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
                  disabled={submitting}
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-2 bg-school-primary-blue text-white rounded-lg hover:bg-school-primary-violet transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Setting up...
                    </>
                  ) : (
                    'Complete Setup'
                  )}
                </button>
              </div>
            </>
          )}
        </form>
      </div>

      {/* Info Box */}
      <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-blue-900 mb-2">
          What happens next?
        </h4>
        <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
          <li>Your finance module will be activated</li>
          <li>You can start creating accounts and fee structures</li>
          <li>System default accounts will be created automatically</li>
        </ul>
      </div>
    </div>
  );
}