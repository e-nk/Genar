'use client';

import { Construction, ArrowLeft, Home } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface ComingSoonProps {
  title?: string;
  description?: string;
  showBackButton?: boolean;
  showHomeButton?: boolean;
}

export default function ComingSoon({
  title = 'Coming Soon',
  description = "We're working hard to bring you something amazing. Stay tuned!",
  showBackButton = true,
  showHomeButton = true,
}: ComingSoonProps) {
  const router = useRouter();

  return (
    <div className="flex-1 flex items-center justify-center p-8">
      <div className="max-w-md w-full text-center">
        {/* Icon */}
        <div className="mb-6">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-school-primary-green/20 mb-4">
            <Construction className="w-10 h-10 text-school-primary-navy" />
          </div>
        </div>

        {/* Title */}
        <h1 className="text-3xl font-bold text-school-primary-navy mb-3">
          {title}
        </h1>

        {/* Subtitle */}
        <p className="text-gray-500 mb-6">
          {description}
        </p>

        {/* Progress indicator */}
        <div className="mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-2.5 h-2.5 rounded-full bg-school-primary-green animate-pulse"></div>
            <div
              className="w-2.5 h-2.5 rounded-full bg-school-primary-green animate-pulse"
              style={{ animationDelay: '0.2s' }}
            ></div>
            <div
              className="w-2.5 h-2.5 rounded-full bg-school-primary-green animate-pulse"
              style={{ animationDelay: '0.4s' }}
            ></div>
          </div>
          <p className="text-xs text-gray-400">Building in progress...</p>
        </div>

        {/* Action buttons */}
        {(showBackButton || showHomeButton) && (
          <div className="flex items-center justify-center gap-3">
            {showBackButton && (
              <button
                onClick={() => router.back()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-white hover:bg-gray-50 text-gray-700 rounded-lg transition-colors border border-gray-200"
              >
                <ArrowLeft className="w-4 h-4" />
                Go Back
              </button>
            )}
            {showHomeButton && (
              <button
                onClick={() => router.push('/school')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm bg-school-primary-navy hover:bg-school-primary-blue text-white rounded-lg transition-colors"
              >
                <Home className="w-4 h-4" />
                Dashboard
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
