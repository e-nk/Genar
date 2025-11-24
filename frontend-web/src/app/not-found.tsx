'use client';

import Link from 'next/link';
import { Construction, Home, ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-lg w-full text-center">
        {/* Icon */}
        <div className="mb-8">
          <div className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-school-primary-green/20 mb-4">
            <Construction className="w-12 h-12 text-school-primary-navy" />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-4xl font-bold text-school-primary-navy mb-4">
          Coming Soon
        </h1>

        {/* Subtitle */}
        <p className="text-lg text-gray-600 mb-2">
          This page is under construction
        </p>
        <p className="text-gray-500 mb-8">
          We're working hard to bring you something amazing. Stay tuned!
        </p>

        {/* Progress indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-3 h-3 rounded-full bg-school-primary-green animate-pulse"></div>
            <div className="w-3 h-3 rounded-full bg-school-primary-green animate-pulse" style={{ animationDelay: '0.2s' }}></div>
            <div className="w-3 h-3 rounded-full bg-school-primary-green animate-pulse" style={{ animationDelay: '0.4s' }}></div>
          </div>
          <p className="text-sm text-gray-400">Building in progress...</p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-2 px-6 py-3 bg-white hover:bg-gray-100 text-gray-700 rounded-lg transition-colors border border-gray-200"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-school-primary-navy hover:bg-school-primary-blue text-white font-semibold rounded-lg transition-colors"
          >
            <Home className="w-4 h-4" />
            Go Home
          </Link>
        </div>

        {/* Footer */}
        <div className="mt-12 pt-8 border-t border-gray-200">
          <p className="text-sm text-gray-400">
            E-SkolHub &copy; {new Date().getFullYear()}
          </p>
        </div>
      </div>
    </div>
  );
}
