import React from 'react';
export interface FixedSidebarLayoutProps {
    brandTitle: string;
    brandSubtitle: string;
    sidebarTopExtra?: React.ReactNode;
    navigation: React.ReactNode;
    sidebarFooter?: React.ReactNode;
    children: React.ReactNode;
}
export declare function FixedSidebarLayout({ brandTitle, brandSubtitle, sidebarTopExtra, navigation, sidebarFooter, children, }: FixedSidebarLayoutProps): React.JSX.Element;
