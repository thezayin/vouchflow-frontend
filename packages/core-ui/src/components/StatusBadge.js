import { jsx as _jsx } from "react/jsx-runtime";
const TONE_STYLES = {
    ok: {
        color: 'var(--vf-ok-text)',
        backgroundColor: 'var(--vf-ok-bg)',
        borderColor: 'var(--vf-ok-border)',
    },
    warn: {
        color: 'var(--vf-warn-text)',
        backgroundColor: 'var(--vf-warn-bg)',
        borderColor: 'var(--vf-warn-border)',
    },
    err: {
        color: 'var(--vf-err-text)',
        backgroundColor: 'var(--vf-err-bg)',
        borderColor: 'var(--vf-err-border)',
    },
    neutral: {
        color: 'var(--vf-text-secondary)',
        backgroundColor: 'var(--vf-surface-subtle)',
        borderColor: 'var(--vf-border-strong)',
    },
};
export function StatusBadge({ tone, children }) {
    return (_jsx("span", { style: {
            display: 'inline-flex',
            alignItems: 'center',
            padding: '2px 9px',
            borderRadius: 'var(--vf-r-badge)',
            fontSize: '11px',
            fontWeight: 600,
            border: '1px solid transparent',
            whiteSpace: 'nowrap',
            ...TONE_STYLES[tone],
        }, children: children }));
}
