import type { ChangeEventHandler, MouseEventHandler, ReactNode, RefObject } from "react";

type BaseProps = { className?: string };

type ButtonContent =
  | { children: string | number; ariaLabel?: string }
  | { children: ReactNode; ariaLabel: string };

export type ButtonProps = BaseProps & ButtonContent & {
  variant?: "primary" | "secondary" | "danger";
  size?: "sm" | "md";
  type?: "button" | "submit" | "reset";
  loading?: boolean;
  disabled?: boolean;
  onClick?: MouseEventHandler<HTMLButtonElement>;
};

type FieldProps = BaseProps & {
  id?: string;
  name?: string;
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  disabled?: boolean;
};

type FieldValue<T> =
  | { value: string; defaultValue?: never; onChange: ChangeEventHandler<T> }
  | { value?: never; defaultValue?: string; onChange?: ChangeEventHandler<T> };

export type InputProps = FieldProps & FieldValue<HTMLInputElement> & {
  type?: "text" | "number" | "datetime-local" | "color";
  placeholder?: string;
  maxLength?: number;
};

export type SelectProps = FieldProps & FieldValue<HTMLSelectElement> & {
  options: readonly { value: string; label: string; disabled?: boolean }[];
};

export type CardProps = BaseProps & { children: ReactNode; title?: string };

export type BadgeProps = BaseProps & {
  children: string;
  tone?: "neutral" | "info" | "success" | "warning" | "danger";
};

export type SpinnerProps = BaseProps & {
  size?: "sm" | "md";
} & ({ decorative: true; label?: never } | { decorative?: false; label: string });

export type ModalProps = BaseProps & {
  open: boolean;
  title: string;
  children: ReactNode;
  onClose: () => void;
  closeDisabled?: boolean;
  initialFocusRef?: RefObject<HTMLElement>;
};
