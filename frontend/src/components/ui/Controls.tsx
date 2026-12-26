import { useId } from "react";
import type { ButtonProps, InputProps, SelectProps, SpinnerProps } from "./contracts";

export function Spinner({ size = "md", label, decorative, className }: SpinnerProps) {
  return <span className={`ui-spinner ${size} ${className ?? ""}`} role={decorative ? undefined : "status"}
    aria-label={label} aria-hidden={decorative || undefined} />;
}

export function Button({ variant = "secondary", size = "md", type = "button", loading,
  disabled, className, children, ariaLabel, onClick }: ButtonProps) {
  return <button className={`ui-button ${variant} ${size} ${className ?? ""}`} type={type}
    aria-label={ariaLabel} aria-busy={loading || undefined} disabled={disabled || loading} onClick={onClick}>
    {loading && <Spinner size="sm" decorative />}{children}
  </button>;
}

function FieldMessages({ id, hint, error }: { id: string; hint?: string; error?: string }) {
  return <>
    {hint && <span className="muted" id={`${id}-hint`}>{hint}</span>}
    {error && <span className="validation" id={`${id}-error`} role="alert">{error}</span>}
  </>;
}

function describedBy(id: string, hint?: string, error?: string) {
  return [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
}

export function Input({ id, label, hint, error, className, ...props }: InputProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <div className={`ui-field ${className ?? ""}`}>
    <label htmlFor={fieldId}>{label}{props.required && <span aria-hidden="true"> *</span>}</label>
    <input {...props} id={fieldId} aria-invalid={Boolean(error)} aria-describedby={describedBy(fieldId, hint, error)} />
    <FieldMessages id={fieldId} hint={hint} error={error} />
  </div>;
}

export function Select({ id, label, hint, error, className, options, ...props }: SelectProps) {
  const generated = useId();
  const fieldId = id ?? generated;
  return <div className={`ui-field ${className ?? ""}`}>
    <label htmlFor={fieldId}>{label}{props.required && <span aria-hidden="true"> *</span>}</label>
    <select {...props} id={fieldId} aria-invalid={Boolean(error)} aria-describedby={describedBy(fieldId, hint, error)}>
      {options.map((option) => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
    </select>
    <FieldMessages id={fieldId} hint={hint} error={error} />
  </div>;
}
