"use client";

import { AnimatePresence, motion } from "motion/react";
import { EASE } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";

/**
 * Quantity control.
 *
 * The digit slides in the direction of the change — up when incrementing, down
 * when decrementing — which makes the outcome legible before the number is even
 * read. Hitting minus at 1 calls `onRemove` if provided, so there is no dead
 * button and no separate confirmation step.
 */
export function QuantityStepper({
  value,
  onChange,
  onRemove,
  min = 1,
  max = 20,
  size = "md",
  disabled,
}: {
  value: number;
  onChange: (next: number) => void;
  onRemove?: () => void;
  min?: number;
  max?: number;
  size?: "sm" | "md";
  disabled?: boolean;
}) {
  const { dict } = useLocale();

  const decrement = () => {
    if (value <= min) {
      onRemove?.();
      return;
    }
    onChange(value - 1);
  };

  const increment = () => {
    if (value >= max) return;
    onChange(value + 1);
  };

  const box = size === "sm" ? "size-8" : "size-11";
  const text = size === "sm" ? "text-[0.875rem]" : "text-[1rem]";

  return (
    <div
      className={cn(
        "inline-flex items-center border border-line-strong",
        disabled && "pointer-events-none opacity-50",
      )}
    >
      <StepButton
        onClick={decrement}
        disabled={value <= min && !onRemove}
        label={dict.product.decrease}
        className={box}
      >
        <span className="block h-px w-3 bg-current" />
      </StepButton>

      <span
        className={cn(
          "relative flex items-center justify-center overflow-hidden",
          size === "sm" ? "h-8 w-9" : "h-11 w-12",
        )}
        aria-live="polite"
        aria-atomic="true"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            initial={{ y: "70%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={{ y: "-70%", opacity: 0 }}
            transition={{ duration: 0.26, ease: EASE.outQuint }}
            className={cn("numeral absolute text-ink", text)}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </span>

      <StepButton
        onClick={increment}
        disabled={value >= max}
        label={dict.product.increase}
        className={box}
      >
        <span className="relative block size-3">
          <span className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-current" />
          <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-current" />
        </span>
      </StepButton>
    </div>
  );
}

function StepButton({
  onClick,
  disabled,
  label,
  className,
  children,
}: {
  onClick: () => void;
  disabled?: boolean;
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "flex items-center justify-center text-stone",
        "transition-colors duration-200 hover:text-ink",
        "disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:text-stone",
        "active:scale-90 motion-reduce:active:scale-100",
        className,
      )}
    >
      {children}
    </button>
  );
}
