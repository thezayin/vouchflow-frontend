import React from 'react';

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article';
  children: React.ReactNode;
}

export function Card({
  as: Tag = 'section',
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <Tag className={`vf-card ${className}`.trim()} {...rest}>
      {children}
    </Tag>
  );
}
