import React from 'react';

export interface FixedSidebarLayoutProps {
  brandTitle: string;
  brandSubtitle: string;
  sidebarTopExtra?: React.ReactNode;
  navigation: React.ReactNode;
  sidebarFooter?: React.ReactNode;
  children: React.ReactNode;
}

export function FixedSidebarLayout({
  brandTitle,
  brandSubtitle,
  sidebarTopExtra,
  navigation,
  sidebarFooter,
  children,
}: FixedSidebarLayoutProps) {
  return (
    <div style={{ display: 'flex', minHeight: '100vh', width: '100%' }}>
      <aside className="vf-sidebar" aria-label="Sidebar navigation">
        <div className="vf-sidebar-top">
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              padding: '4px 10px 4px',
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: '32px',
                height: '32px',
                borderRadius: '9999px',
                background: 'var(--vf-action)',
                color: '#FFFFFF',
                fontWeight: 600,
                fontSize: '13px',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              VF
            </span>
            <div style={{ minWidth: 0 }}>
              <div
                style={{
                  fontSize: '14px',
                  fontWeight: 600,
                  color: 'var(--vf-text)',
                }}
              >
                {brandTitle}
              </div>
              <div
                style={{
                  fontSize: '12px',
                  color: 'var(--vf-text-muted-canvas)',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {brandSubtitle}
              </div>
            </div>
          </div>

          {sidebarTopExtra}
        </div>

        <div className="vf-sidebar-scroll">{navigation}</div>

        {sidebarFooter ? (
          <div className="vf-sidebar-footer">{sidebarFooter}</div>
        ) : null}
      </aside>

      <div className="vf-main">
        <main className="vf-content-column">{children}</main>
      </div>
    </div>
  );
}
