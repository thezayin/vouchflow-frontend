import { useEffect, useMemo, useRef, useState } from 'react';
import { Command, CornerDownLeft, Search, Terminal, X } from 'lucide-react';
import { AdminBusinessRow } from '@vouchflow/core-domain';
import { ALL_ADMIN_LEAVES } from '../navigation/adminRoutes';

export interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  onNavigate: (path: string) => void;
  onOpenCliWithCommand: (cmd: string) => void;
  businesses: AdminBusinessRow[];
}

interface PaletteItem {
  id: string;
  category: 'Navigation' | 'CLI Command' | 'Tenant';
  label: string;
  hint: string;
  keywords: string;
  onSelect: () => void;
}

export function CommandPaletteModal({
  open,
  onClose,
  onNavigate,
  onOpenCliWithCommand,
  businesses,
}: CommandPaletteModalProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const navItems: PaletteItem[] = ALL_ADMIN_LEAVES.map((leaf) => ({
      id: `nav:${leaf.path}`,
      category: 'Navigation',
      label: leaf.title,
      hint: leaf.path,
      keywords: `${leaf.label} ${leaf.title} ${leaf.keywords.join(' ')}`,
      onSelect: () => {
        onNavigate(leaf.path);
        onClose();
      },
    }));

    const cliCommands: PaletteItem[] = [
      { id: 'cli:health', category: 'CLI Command', label: 'Run Provider & Infrastructure Health Check', hint: 'health', keywords: 'health ping db redis twilio resend status', onSelect: () => { onOpenCliWithCommand('health'); onClose(); } },
      { id: 'cli:queues', category: 'CLI Command', label: 'Inspect Live BullMQ Queue Counts', hint: 'queues status', keywords: 'queues bullmq workers failed waiting jobs', onSelect: () => { onOpenCliWithCommand('queues status'); onClose(); } },
      { id: 'cli:tenants', category: 'CLI Command', label: 'List All Tenants & Quota Utilization', hint: 'tenants list', keywords: 'tenants list businesses plans usage', onSelect: () => { onOpenCliWithCommand('tenants list'); onClose(); } },
      { id: 'cli:dlq', category: 'CLI Command', label: 'Inspect Dead-Letter Queue Items', hint: 'dlq list', keywords: 'dlq dead-letter replay failed dispatches', onSelect: () => { onOpenCliWithCommand('dlq list'); onClose(); } },
      { id: 'cli:flags', category: 'CLI Command', label: 'View Active Feature Flags & Maintenance Banner', hint: 'flags list', keywords: 'flags banner maintenance signups sms email', onSelect: () => { onOpenCliWithCommand('flags list'); onClose(); } },
    ];

    const tenantItems: PaletteItem[] = businesses.map((b) => ({
      id: `biz:${b.id}`,
      category: 'Tenant',
      label: `${b.name} (${b.plan} · ${b.usedThisPeriod}/${b.monthlyLimit})`,
      hint: b.ownerEmail,
      keywords: `${b.name} ${b.ownerEmail} ${b.plan} ${b.id}`,
      onSelect: () => {
        onNavigate('/admin/tenants/subscriptions');
        onClose();
      },
    }));

    return [...navItems, ...cliCommands, ...tenantItems];
  }, [businesses, onClose, onNavigate, onOpenCliWithCommand]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 14);
    return items
      .filter(
        (item) =>
          item.label.toLowerCase().includes(q) ||
          item.hint.toLowerCase().includes(q) ||
          item.keywords.toLowerCase().includes(q)
      )
      .slice(0, 16);
  }, [items, query]);

  useEffect(() => { setActiveIndex(0); }, [query]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Admin Command Palette"
      onClick={onClose}
      style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.55)', backdropFilter: 'blur(3px)', display: 'flex', alignItems: 'flex-start', justifyContent: 'center', paddingTop: '10vh', zIndex: 100 }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{ width: 'min(640px, 92vw)', background: 'var(--vf-surface)', border: '1px solid var(--vf-border-strong)', borderRadius: '18px', boxShadow: '0 24px 60px rgba(0,0,0,0.24)', overflow: 'hidden' }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', padding: '14px 16px', borderBottom: '1px solid var(--vf-border)' }}>
          <Search size={16} />
          <input
            ref={inputRef}
            type="text"
            placeholder="Jump to Postgres, Redis, Tenants, or run an ops command..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') { e.preventDefault(); onClose(); }
              else if (e.key === 'ArrowDown') { e.preventDefault(); setActiveIndex((i) => Math.min(filtered.length - 1, i + 1)); }
              else if (e.key === 'ArrowUp') { e.preventDefault(); setActiveIndex((i) => Math.max(0, i - 1)); }
              else if (e.key === 'Enter' && filtered[activeIndex]) { e.preventDefault(); filtered[activeIndex].onSelect(); }
            }}
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: '14px', background: 'transparent', color: 'var(--vf-text)' }}
          />
          <button type="button" onClick={onClose} aria-label="Close command palette" style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: 'var(--vf-text-muted-surface)' }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ maxHeight: '360px', overflowY: 'auto', padding: '8px' }}>
          {filtered.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', fontSize: '13px', opacity: 0.7 }}>No matching pages, tenants, or CLI commands.</div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={item.onSelect}
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '10px 12px', borderRadius: '10px', border: 'none', background: active ? 'var(--vf-hover)' : 'transparent', color: 'var(--vf-text)', cursor: 'pointer', textAlign: 'left', fontSize: '13px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                    {item.category === 'CLI Command' ? <Terminal size={14} /> : <Command size={14} />}
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</div>
                      <div style={{ fontSize: '11px', color: 'var(--vf-text-muted-surface)' }}>{item.category} · <code>{item.hint}</code></div>
                    </div>
                  </div>
                  {active ? <CornerDownLeft size={14} /> : null}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
