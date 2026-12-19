import React from 'react';

interface TouchButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  fullWidth?: boolean;
}

export function TouchButton({ variant = 'primary', fullWidth = false, className = '', children, ...props }: TouchButtonProps) {
  const base = 'min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg font-medium text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed px-4';

  const variants = {
    primary:   'bg-brand-600 text-white hover:opacity-90',
    secondary: 'bg-accent-soft text-accent-strong border border-accent-line hover:opacity-90',
    ghost:     'text-ink-muted hover:text-ink hover:bg-accent-soft-strong',
    danger:    'text-danger-ink hover:text-danger-ink hover:bg-danger-soft',
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
