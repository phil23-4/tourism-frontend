import { forwardRef } from 'react';
import Spinner from './Spinner';

const VARIANT_CLASSES = {
  primary: 'admin-btn-primary',
  secondary: 'admin-btn-secondary',
  accent: 'admin-btn-accent',
  soft: 'admin-btn-soft',
  danger: 'admin-btn-danger',
  'danger-subtle': 'admin-btn-danger-subtle',
};

const SIZE_CLASSES = {
  sm: "relative h-9 px-4 text-[13px] after:absolute after:-inset-1 after:content-['']",
  md: '',
  lg: 'h-[52px] px-7 text-[15px]',
};

const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    type = 'button',
    loading = false,
    disabled = false,
    className = '',
    children,
    ...props
  },
  ref
) {
  const variantClass = VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary;
  const sizeClass = SIZE_CLASSES[size] ?? '';

  return (
    <button
      ref={ref}
      type={type}
      className={`admin-btn ${variantClass} ${sizeClass} ${className}`}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner className="h-3.5 w-3.5" /> : null}
      {children}
    </button>
  );
});

export default Button;
