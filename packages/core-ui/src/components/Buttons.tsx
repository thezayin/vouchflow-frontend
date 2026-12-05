import React from 'react';

export function PrimaryPillButton({
  className = '',
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={`vf-btn-primary ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}

export function OutlinePillButton({
  className = '',
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button className={`vf-btn-outline ${className}`.trim()} {...rest}>
      {children}
    </button>
  );
}
