
import { ReactNode } from 'react';

interface A4ContainerProps {
  children: ReactNode;
  className?: string;
}

export default function A4Container({ children, className = '' }: A4ContainerProps) {
  return (
    <div className={`max-w-[1400px] mx-auto px-6 ${className}`}>
      {children}
    </div>
  );
}