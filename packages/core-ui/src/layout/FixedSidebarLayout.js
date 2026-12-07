import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
export function FixedSidebarLayout({ brandTitle, brandSubtitle, sidebarTopExtra, navigation, sidebarFooter, children, }) {
    return (_jsxs("div", { style: { display: 'flex', minHeight: '100vh', width: '100%' }, children: [_jsxs("aside", { className: "vf-sidebar", "aria-label": "Sidebar navigation", children: [_jsxs("div", { className: "vf-sidebar-top", children: [_jsxs("div", { style: {
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '10px',
                                    padding: '4px 10px 4px',
                                }, children: [_jsx("span", { "aria-hidden": "true", style: {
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
                                        }, children: "VF" }), _jsxs("div", { style: { minWidth: 0 }, children: [_jsx("div", { style: {
                                                    fontSize: '14px',
                                                    fontWeight: 600,
                                                    color: 'var(--vf-text)',
                                                }, children: brandTitle }), _jsx("div", { style: {
                                                    fontSize: '12px',
                                                    color: 'var(--vf-text-muted-canvas)',
                                                    whiteSpace: 'nowrap',
                                                    overflow: 'hidden',
                                                    textOverflow: 'ellipsis',
                                                }, children: brandSubtitle })] })] }), sidebarTopExtra] }), _jsx("div", { className: "vf-sidebar-scroll", children: navigation }), sidebarFooter ? (_jsx("div", { className: "vf-sidebar-footer", children: sidebarFooter })) : null] }), _jsx("div", { className: "vf-main", children: _jsx("main", { className: "vf-content-column", children: children }) })] }));
}
