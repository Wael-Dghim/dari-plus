"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cn } from "@/lib/utils";

/**
 * Form controls.
 *
 * The house style is an underline, not a box: a hairline that thickens and
 * darkens on focus. Fewer edges on screen, and the focus state is unmistakable
 * without a coloured halo. Errors are announced through `aria-describedby` and
 * `role="alert"`, not colour alone.
 */

const controlBase = cn(
  "w-full border-0 border-b border-line-strong bg-transparent pb-2.5 pt-1",
  "text-[0.9375rem] text-ink placeholder:text-mist/80",
  "transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
  "focus:border-ink focus:shadow-[0_1px_0_0_var(--color-ink)] focus:outline-none",
  "disabled:opacity-50",
  "aria-[invalid=true]:border-danger aria-[invalid=true]:shadow-[0_1px_0_0_var(--color-danger)]",
);

const labelBase = "label-meta block text-stone";

export interface FieldWrapperProps {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  optionalLabel?: string;
  className?: string;
  children: ReactNode;
}

export function FieldWrapper({
  label,
  htmlFor,
  error,
  hint,
  optional,
  optionalLabel = "facultatif",
  className,
  children,
}: FieldWrapperProps) {
  return (
    <div className={cn("group/field", className)}>
      <label htmlFor={htmlFor} className={cn(labelBase, "mb-2.5 flex items-baseline gap-2")}>
        <span>{label}</span>
        {optional ? (
          <span className="text-[0.6875rem] normal-case tracking-normal text-mist">
            ({optionalLabel})
          </span>
        ) : null}
      </label>

      {children}

      {/* Reserve no space when clean — the layout shouldn't jump on error, so
          the message animates in beneath rather than pushing from within. */}
      <div
        className={cn(
          "grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          error || hint ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0",
        )}
      >
        <div className="overflow-hidden">
          <p
            id={`${htmlFor}-msg`}
            role={error ? "alert" : undefined}
            className={cn(
              "pt-2 text-[0.8125rem] leading-snug",
              error ? "text-danger" : "text-mist",
            )}
          >
            {error || hint}
          </p>
        </div>
      </div>
    </div>
  );
}

/* ==========================================================================
   Controls
   ========================================================================== */

export interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  optionalLabel?: string;
  wrapperClassName?: string;
}

export const TextField = forwardRef<HTMLInputElement, TextFieldProps>(
  (
    { label, error, hint, optional, optionalLabel, className, wrapperClassName, id, ...props },
    ref,
  ) => {
    const generated = useId();
    const fieldId = id ?? generated;

    return (
      <FieldWrapper
        label={label}
        htmlFor={fieldId}
        error={error}
        hint={hint}
        optional={optional}
        optionalLabel={optionalLabel}
        className={wrapperClassName}
      >
        <input
          ref={ref}
          id={fieldId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${fieldId}-msg` : undefined}
          className={cn(controlBase, className)}
          {...props}
        />
      </FieldWrapper>
    );
  },
);
TextField.displayName = "TextField";

export interface TextAreaFieldProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  optionalLabel?: string;
  wrapperClassName?: string;
}

export const TextAreaField = forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
  (
    { label, error, hint, optional, optionalLabel, className, wrapperClassName, id, ...props },
    ref,
  ) => {
    const generated = useId();
    const fieldId = id ?? generated;

    return (
      <FieldWrapper
        label={label}
        htmlFor={fieldId}
        error={error}
        hint={hint}
        optional={optional}
        optionalLabel={optionalLabel}
        className={wrapperClassName}
      >
        <textarea
          ref={ref}
          id={fieldId}
          rows={5}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || hint ? `${fieldId}-msg` : undefined}
          className={cn(controlBase, "resize-y leading-relaxed", className)}
          {...props}
        />
      </FieldWrapper>
    );
  },
);
TextAreaField.displayName = "TextAreaField";

export interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  optionalLabel?: string;
  wrapperClassName?: string;
  children: ReactNode;
}

export const SelectField = forwardRef<HTMLSelectElement, SelectFieldProps>(
  (
    {
      label,
      error,
      hint,
      optional,
      optionalLabel,
      className,
      wrapperClassName,
      id,
      children,
      ...props
    },
    ref,
  ) => {
    const generated = useId();
    const fieldId = id ?? generated;

    return (
      <FieldWrapper
        label={label}
        htmlFor={fieldId}
        error={error}
        hint={hint}
        optional={optional}
        optionalLabel={optionalLabel}
        className={wrapperClassName}
      >
        <div className="relative">
          <select
            ref={ref}
            id={fieldId}
            aria-invalid={error ? true : undefined}
            aria-describedby={error || hint ? `${fieldId}-msg` : undefined}
            className={cn(
              controlBase,
              "appearance-none pe-8",
              // The native select's own arrow is replaced below so it can be
              // positioned logically and inherit the palette.
              className,
            )}
            {...props}
          >
            {children}
          </select>
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 end-0 flex items-center pb-2 text-mist"
          >
            <svg width="11" height="7" viewBox="0 0 11 7" fill="none">
              <path d="M1 1L5.5 5.5L10 1" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </span>
        </div>
      </FieldWrapper>
    );
  },
);
SelectField.displayName = "SelectField";

/* ==========================================================================
   Checkbox — a square that fills, rather than a tick that appears
   ========================================================================== */

export interface CheckboxFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: ReactNode;
  wrapperClassName?: string;
}

export const CheckboxField = forwardRef<HTMLInputElement, CheckboxFieldProps>(
  ({ label, className, wrapperClassName, id, ...props }, ref) => {
    const generated = useId();
    const fieldId = id ?? generated;

    return (
      <div className={cn("flex items-start gap-3", wrapperClassName)}>
        <span className="relative mt-0.5 inline-flex size-[18px] shrink-0">
          <input
            ref={ref}
            id={fieldId}
            type="checkbox"
            className={cn("peer absolute inset-0 z-10 cursor-pointer opacity-0", className)}
            {...props}
          />
          <span
            aria-hidden="true"
            className={cn(
              "pointer-events-none absolute inset-0 border border-line-strong",
              "transition-colors duration-200",
              "peer-checked:border-ink peer-checked:bg-ink",
              "peer-focus-visible:outline peer-focus-visible:outline-[1.5px]",
              "peer-focus-visible:outline-offset-[3px] peer-focus-visible:outline-ink",
            )}
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 18 18"
            className={cn(
              "pointer-events-none absolute inset-0 text-paper",
              "scale-50 opacity-0 transition-all duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
              "peer-checked:scale-100 peer-checked:opacity-100",
            )}
          >
            <path
              d="M4 9.2L7.4 12.5L14 5.8"
              stroke="currentColor"
              strokeWidth="1.6"
              fill="none"
            />
          </svg>
        </span>
        <label
          htmlFor={fieldId}
          className="cursor-pointer text-[0.875rem] leading-snug text-stone"
        >
          {label}
        </label>
      </div>
    );
  },
);
CheckboxField.displayName = "CheckboxField";
