import type { ChangeEvent, ReactNode, TextareaHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "ghost";

interface PageLayoutProps {
  children: ReactNode;
}

interface TopBarProps {
  title?: string;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
}

interface ButtonProps {
  children: ReactNode;
  onClick?: () => void;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  fullWidth?: boolean;
}

interface IconButtonProps {
  label: string;
  icon: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
}

interface TextInputProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  error?: string;
}

interface TextareaProps
  extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "value" | "onChange"> {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
}

interface ChipProps {
  active?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  children: ReactNode;
}

interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastProps {
  open: boolean;
  message: string;
}

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

interface BottomSheetProps {
  open: boolean;
  title?: string;
  children: ReactNode;
  onClose: () => void;
}

interface SectionTitleProps {
  children: ReactNode;
  subtitle?: string;
}

/* =========================
   Shared class helpers
========================= */

function getButtonClassName(variant: ButtonVariant, fullWidth?: boolean) {
  const base = "ui-button";
  const width = fullWidth ? " ui-button--full" : "";

  if (variant === "primary") {
    return `${base} ui-button--primary${width}`;
  }

  if (variant === "secondary") {
    return `${base} ui-button--secondary${width}`;
  }

  return `${base} ui-button--ghost${width}`;
}

/* =========================
   Layout
========================= */

export function PageLayout({ children }: PageLayoutProps) {
  return <main className="page-shell">{children}</main>;
}

export function TopBar({ title, leftSlot, rightSlot }: TopBarProps) {
  return (
    <header className="top-bar">
      <div className="top-bar__side">{leftSlot}</div>
      <div className="top-bar__center">{title ? <h1 className="top-bar__title">{title}</h1> : null}</div>
      <div className="top-bar__side top-bar__side--right">{rightSlot}</div>
    </header>
  );
}

/* =========================
   Buttons
========================= */

export function PrimaryButton({
  children,
  onClick,
  type = "button",
  disabled,
  fullWidth,
}: ButtonProps) {
  return (
    <button
      className={getButtonClassName("primary", fullWidth)}
      type={type}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function SecondaryButton({
  children,
  onClick,
  type = "button",
  disabled,
  fullWidth,
}: ButtonProps) {
  return (
    <button
      className={getButtonClassName("secondary", fullWidth)}
      type={type}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  onClick,
  type = "button",
  disabled,
  fullWidth,
}: ButtonProps) {
  return (
    <button
      className={getButtonClassName("ghost", fullWidth)}
      type={type}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  );
}

export function IconButton({ label, icon, onClick, disabled }: IconButtonProps) {
  return (
    <button
      type="button"
      className="icon-button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      <span className="icon-button__icon" aria-hidden="true">
        {icon}
      </span>
    </button>
  );
}

/* =========================
   Form controls
========================= */

export function TextInput({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  inputMode,
  error,
}: TextInputProps) {
  return (
    <label className="field">
      {label ? <span className="field__label">{label}</span> : null}
      <input
        className={`field__control ${error ? "field__control--error" : ""}`}
        type={type}
        inputMode={inputMode}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? <span className="field__error">{error}</span> : null}
    </label>
  );
}

export function Textarea({
  label,
  value,
  onChange,
  placeholder,
  rows = 4,
  error,
  ...rest
}: TextareaProps) {
  return (
    <label className="field">
      {label ? <span className="field__label">{label}</span> : null}
      <textarea
        className={`field__control field__control--textarea ${
          error ? "field__control--error" : ""
        }`}
        value={value}
        placeholder={placeholder}
        rows={rows}
        onChange={(event: ChangeEvent<HTMLTextAreaElement>) =>
          onChange(event.target.value)
        }
        {...rest}
      />
      {error ? <span className="field__error">{error}</span> : null}
    </label>
  );
}

export function Select({
  label,
  value,
  onChange,
  options,
  placeholder,
  error,
}: SelectProps) {
  return (
    <label className="field">
      {label ? <span className="field__label">{label}</span> : null}
      <select
        className={`field__control ${error ? "field__control--error" : ""}`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {placeholder ? <option value="">{placeholder}</option> : null}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? <span className="field__error">{error}</span> : null}
    </label>
  );
}

/* =========================
   Small UI blocks
========================= */

export function Chip({ active, onClick, onRemove, children }: ChipProps) {
  return (
    <div className={`chip ${active ? "chip--active" : ""}`}>
      <button type="button" className="chip__button" onClick={onClick}>
        {children}
      </button>
      {onRemove ? (
        <button
          type="button"
          className="chip__remove"
          aria-label="Удалить"
          onClick={onRemove}
        >
          ×
        </button>
      ) : null}
    </div>
  );
}

export function SectionTitle({ children, subtitle }: SectionTitleProps) {
  return (
    <div className="section-title">
      <h2 className="section-title__heading">{children}</h2>
      {subtitle ? <p className="section-title__subtitle">{subtitle}</p> : null}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <div className="empty-state card">
      <div className="empty-state__icon" aria-hidden="true">
        🍽️
      </div>
      <h3 className="empty-state__title">{title}</h3>
      {description ? <p className="empty-state__description">{description}</p> : null}
      {actionLabel && onAction ? (
        <div className="empty-state__action">
          <PrimaryButton onClick={onAction}>{actionLabel}</PrimaryButton>
        </div>
      ) : null}
    </div>
  );
}

export function Toast({ open, message }: ToastProps) {
  if (!open) {
    return null;
  }

  return <div className="toast">{message}</div>;
}

/* =========================
   Dialogs / overlays
========================= */

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = "Отмена",
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="overlay" role="presentation" onClick={onCancel}>
      <div
        className="dialog card"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <h3 className="dialog__title">{title}</h3>
        {description ? <p className="dialog__description">{description}</p> : null}

        <div className="dialog__actions">
          <SecondaryButton onClick={onCancel} fullWidth>
            {cancelLabel}
          </SecondaryButton>
          <PrimaryButton onClick={onConfirm} fullWidth>
            {confirmLabel}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

export function BottomSheet({
  open,
  title,
  children,
  onClose,
}: BottomSheetProps) {
  if (!open) {
    return null;
  }

  return (
    <div className="overlay" role="presentation" onClick={onClose}>
      <div
        className="bottom-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title || "Нижнее меню"}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="bottom-sheet__handle" aria-hidden="true" />
        {title ? <h3 className="bottom-sheet__title">{title}</h3> : null}
        <div className="bottom-sheet__content">{children}</div>
      </div>
    </div>
  );
}