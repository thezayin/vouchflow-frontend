import { jsx as _jsx } from "react/jsx-runtime";
export function Card({ as: Tag = 'section', className = '', children, ...rest }) {
    return (_jsx(Tag, { className: `vf-card ${className}`.trim(), ...rest, children: children }));
}
