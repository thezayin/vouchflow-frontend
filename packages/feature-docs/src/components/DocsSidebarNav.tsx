import { ApiEndpointDoc } from '@vouchflow/core-domain';
import { MethodBadge } from './MethodBadge';

export interface DocsSidebarSearchProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export function DocsSidebarSearch({
  searchQuery,
  onSearchChange,
}: DocsSidebarSearchProps) {
  return (
    <input
      type="search"
      value={searchQuery}
      onChange={(e) => onSearchChange(e.target.value)}
      placeholder="Filter endpoints..."
      aria-label="Filter API endpoints"
      style={{
        width: '100%',
        padding: '10px 12px',
        borderRadius: '14px',
        border: '1px solid var(--vf-border-strong)',
        background: 'var(--vf-surface)',
        color: 'var(--vf-text)',
        fontSize: '13px',
      }}
    />
  );
}

export interface DocsSidebarNavProps {
  endpoints: readonly ApiEndpointDoc[];
  selectedId: string;
  onSelectEndpoint: (id: string) => void;
}

export function DocsSidebarNav({
  endpoints,
  selectedId,
  onSelectEndpoint,
}: DocsSidebarNavProps) {
  return (
    <nav className="vf-nav-list" aria-label="API endpoints">
      {endpoints.map((ep) => {
        const isActive = ep.id === selectedId;
        return (
          <button
            key={ep.id}
            type="button"
            onClick={() => onSelectEndpoint(ep.id)}
            className={`vf-nav-item ${isActive ? 'is-active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            style={{ gap: '8px' }}
          >
            <span
              style={{
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                fontSize: '13px',
              }}
            >
              {ep.path}
            </span>
            <MethodBadge method={ep.method} />
          </button>
        );
      })}
    </nav>
  );
}
