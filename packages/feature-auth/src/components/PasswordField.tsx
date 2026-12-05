import { Eye, EyeOff } from 'lucide-react';

export interface PasswordFieldProps {
  label: string;
  value: string;
  placeholder?: string;
  showPassword: boolean;
  autoComplete?: string;
  onChange: (value: string) => void;
  onToggleVisibility: () => void;
}

export function PasswordField({
  label,
  value,
  placeholder = 'Enter password',
  showPassword,
  autoComplete,
  onChange,
  onToggleVisibility,
}: PasswordFieldProps) {
  return (
    <label className="vf-auth-label">
      <span>{label}</span>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
        <input
          type={showPassword ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="vf-auth-input"
          style={{ paddingRight: '44px' }}
        />
        <button
          type="button"
          onClick={onToggleVisibility}
          aria-label={showPassword ? 'Hide password' : 'Show password'}
          style={{
            position: 'absolute',
            right: '10px',
            background: 'none',
            border: 'none',
            color: 'var(--vf-text-muted-surface)',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            padding: '4px',
          }}
        >
          {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </label>
  );
}
