import { jsx as _jsx } from "react/jsx-runtime";
export function PrimaryPillButton({ className = '', children, ...rest }) {
    return (_jsx("button", { className: `vf-btn-primary ${className}`.trim(), ...rest, children: children }));
}
export function OutlinePillButton({ className = '', children, ...rest }) {
    return (_jsx("button", { className: `vf-btn-outline ${className}`.trim(), ...rest, children: children }));
}
