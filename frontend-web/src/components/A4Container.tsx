
import { ReactNode } from 'react';

interface A4ContainerProps {
  children: ReactNode;
  className?: string;
  /** Use narrower container for more compact layouts (A4 paper width: 210mm ≈ 800px) */
  compact?: boolean;
}

export default function A4Container({ children, className = '', compact = false }: A4ContainerProps) {
  return (
    <div
      className={`
        mx-auto
        ${compact ? 'max-w-[800px]' : 'max-w-[1200px]'}
        px-3 sm:px-4 md:px-6 lg:px-8
        ${className}
      `}
    >
      {children}
    </div>
  );
}