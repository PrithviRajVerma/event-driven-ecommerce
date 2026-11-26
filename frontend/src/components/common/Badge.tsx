import React from 'react';
import { clsx } from 'clsx';

interface BadgeProps {
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'info';
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({
  variant = 'default',
  children,
  className,
}) => {
  const variantStyles = {
    default: 'bg-[#EFECE6] text-[#57534E] border-[#E6E2D8]',
    success: 'bg-[#F0FDF4] text-[#14532D] border-[#22C55E]/25',
    warning: 'bg-amber-50 text-amber-800 border-amber-700/25',
    danger: 'bg-red-50 text-red-700 border-red-200',
    info: 'bg-stone-100 text-[#141413] border-[#E6E2D8]',
  };

  return (
    <span
      className={clsx(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border',
        variantStyles[variant],
        className
      )}
    >
      {children}
    </span>
  );
};
