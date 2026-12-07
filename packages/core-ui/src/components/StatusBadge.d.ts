import React from 'react';
export type BadgeTone = 'ok' | 'warn' | 'err' | 'neutral';
export interface StatusBadgeProps {
    tone: BadgeTone;
    children: React.ReactNode;
}
export declare function StatusBadge({ tone, children }: StatusBadgeProps): React.JSX.Element;
