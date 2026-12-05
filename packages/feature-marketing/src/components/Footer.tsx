import { Link } from 'react-router-dom';
import { AuthSession } from '@vouchflow/core-domain';

interface FooterProps {
  session: AuthSession | null;
}

export function Footer({ session }: FooterProps) {
  return (
    <footer
      style={{
        borderTop: '1px solid var(--vf-border)',
        backgroundColor: 'var(--vf-surface)',
        marginTop: '16px',
      }}
    >
      <div
        style={{
          maxWidth: '1160px',
          margin: '0 auto',
          padding: '28px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div style={{ fontWeight: 700, fontSize: '14px' }}>VouchFlow</div>
          <div style={{ fontSize: '12px', color: 'var(--vf-text-muted-surface)', marginTop: '2px' }}>
            Review dispatch automation, quota enforcement, and operational telemetry.
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap', fontSize: '13px' }}>
          <Link to="/docs" style={{ color: 'var(--vf-text-secondary)', textDecoration: 'none' }}>
            API Documentation
          </Link>
          <Link to="/login" style={{ color: 'var(--vf-text-secondary)', textDecoration: 'none' }}>
            Sign In
          </Link>
          <Link to="/signup" style={{ color: 'var(--vf-text-secondary)', textDecoration: 'none' }}>
            Create Account
          </Link>
          {session && (
            <Link to="/dashboard" style={{ color: 'var(--vf-text-secondary)', textDecoration: 'none' }}>
              Dashboard
            </Link>
          )}
          {session?.user.role === 'SUPER_ADMIN' && (
            <Link to="/admin" style={{ color: 'var(--vf-text-secondary)', textDecoration: 'none' }}>
              Admin Console
            </Link>
          )}
        </div>
      </div>
    </footer>
  );
}
