import { useId, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { useSelectionIndicator } from "./useSelectionIndicator";

type ButtonProps = ComponentPropsWithoutRef<"button"> & {
  variant?: "secondary" | "primary" | "danger" | "icon" | "link";
};

export function Button({
  variant = "secondary",
  className = "",
  ...props
}: ButtonProps) {
  const appearance =
    variant === "icon"
      ? "os-icon-button"
      : variant === "link"
        ? "os-link"
        : variant === "secondary"
          ? "os-button"
          : `os-button ${variant}`;
  return (
    <button
      type="button"
      className={`${appearance} ${className}`.trim()}
      {...props}
    />
  );
}

export function Badge({
  state,
  children,
}: {
  state: string;
  children: ReactNode;
}) {
  return <span className={`os-badge ${state}`}>{children}</span>;
}

export function StatusSwitch({
  label,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  checked: boolean;
  onChange: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      className="os-switch"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      disabled={disabled}
      onClick={onChange}
    >
      <span aria-hidden="true" />
    </button>
  );
}

export function Metric({
  icon,
  label,
  value,
  tone = "blue",
}: {
  icon?: ReactNode;
  label: string;
  value: string | number;
  tone?: string;
}) {
  return (
    <div className={`os-kpi tone-${tone}`}>
      {icon && (
        <span className="os-metric-icon" aria-hidden="true">
          {icon}
        </span>
      )}
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

export function SegmentedControl<Value extends string>({
  options,
  value,
  onChange,
  label,
  wrap,
  ...props
}: {
  options: Record<Value, string>;
  value: Value;
  onChange: (value: Value) => void;
  label: string;
  wrap?: boolean;
  "data-tour"?: string;
}) {
  const { track, indicator } = useSelectionIndicator(value);

  return (
    <div
      {...props}
      className="os-segmented os-view-tabs"
      ref={track}
      data-wrap={wrap || undefined}
      role="group"
      aria-label={label}
    >
      <span ref={indicator} className="os-segment-marker" aria-hidden="true" />
      {(Object.keys(options) as Value[]).map((option) => (
        <button
          key={option}
          type="button"
          data-indicator-anchor={option === value}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {options[option]}
        </button>
      ))}
    </div>
  );
}

export function Disclosure({
  label,
  open,
  onToggle,
  children,
  className = "",
}: {
  label: ReactNode;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <>
      <button
        className={`os-group-title ${className}`}
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={onToggle}
      >
        {label}
      </button>
      <div
        id={id}
        className="os-disclosure"
        data-open={open}
        aria-hidden={!open}
        ref={(element) => element?.toggleAttribute("inert", !open)}
      >
        <div>{children}</div>
      </div>
    </>
  );
}
