import React from 'react';
export interface CardProps extends React.HTMLAttributes<HTMLElement> {
    as?: 'div' | 'section' | 'article';
    children: React.ReactNode;
}
export declare function Card({ as: Tag, className, children, ...rest }: CardProps): React.JSX.Element;
