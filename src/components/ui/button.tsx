"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

/**
 * Buttons.
 *
 * The micro-interaction is a wipe: a background panel grows from the leading
 * edge on hover while the label stays put. It reads as a material sliding into
 * place rather than a colour flashing, and it costs one transform.
 *
 * `transform-origin` is set per direction and flipped under RTL so the wipe
 * always travels with the reading direction.
 */
const buttonVariants = cva(
  cn(
    "group/btn relative isolate inline-flex items-center justify-center gap-3",
    "cursor-pointer select-none whitespace-nowrap",
    "transition-[color,border-color,opacity,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)]",
    "active:scale-[0.985]",
    "disabled:pointer-events-none disabled:opacity-40",
    "focus-visible:outline-1.5",
  ),
  {
    variants: {
      variant: {
        /** Primary: ink field, wipes to brass on hover. */
        solid: cn(
          "border border-ink bg-ink text-paper",
          "before:absolute before:inset-0 before:-z-10 before:bg-brass",
          "before:origin-left rtl:before:origin-right before:scale-x-0 hover:before:scale-x-100",
          "before:transition-transform before:duration-[420ms] before:ease-[cubic-bezier(0.22,1,0.36,1)]",
          "hover:border-brass motion-reduce:before:transition-none",
        ),
        /** Secondary: hairline outline that fills with ink. */
        outline: cn(
          "border border-line-strong text-ink",
          "before:absolute before:inset-0 before:-z-10 before:bg-ink",
          "before:origin-left rtl:before:origin-right before:scale-x-0 hover:before:scale-x-100",
          "before:transition-transform before:duration-[420ms] before:ease-[cubic-bezier(0.22,1,0.36,1)]",
          "hover:border-ink hover:text-paper motion-reduce:before:transition-none",
        ),
        /** For use on ink / photographic grounds. */
        inverse: cn(
          "border border-paper/40 text-paper",
          "before:absolute before:inset-0 before:-z-10 before:bg-paper",
          "before:origin-left rtl:before:origin-right before:scale-x-0 hover:before:scale-x-100",
          "before:transition-transform before:duration-[420ms] before:ease-[cubic-bezier(0.22,1,0.36,1)]",
          "hover:border-paper hover:text-ink motion-reduce:before:transition-none",
        ),
        /** Text button with an underline that draws in from the leading edge. */
        link: cn(
          "text-ink underline-offset-[6px]",
          "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-current",
          "after:origin-right rtl:after:origin-left after:scale-x-100",
          "hover:after:origin-left rtl:hover:after:origin-right hover:after:scale-x-0",
          "after:transition-transform after:duration-[380ms] after:ease-[cubic-bezier(0.22,1,0.36,1)]",
        ),
        ghost: "text-stone hover:text-ink",
        danger: "border border-danger/50 text-danger hover:bg-danger hover:text-paper",
      },
      size: {
        sm: "h-9 px-4 text-[0.6875rem] tracking-[0.18em] uppercase",
        md: "h-12 px-7 text-[0.75rem] tracking-[0.2em] uppercase",
        lg: "h-14 px-9 text-[0.8125rem] tracking-[0.2em] uppercase",
        /** No padding — for link/ghost usage inside copy. */
        inline: "h-auto p-0 text-[0.75rem] tracking-[0.16em] uppercase",
        icon: "size-11",
      },
    },
    defaultVariants: { variant: "solid", size: "md" },
  },
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        {...props}
      >
        {children}
      </Comp>
    );
  },
);
Button.displayName = "Button";

/**
 * The arrow that accompanies most CTAs. It advances on hover, and mirrors
 * itself under RTL so "forward" always means "onward in the reading direction".
 */
export function ButtonArrow({ className }: { className?: string }) {
  return (
    // Two elements on purpose: the outer one owns the hover travel, the inner
    // one owns the RTL mirror. Composing both on a single element makes the
    // translate direction depend on the scale sign, which is a trap.
    <span
      aria-hidden="true"
      className={cn(
        "inline-block transition-transform duration-[380ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
        "group-hover/btn:translate-x-1 rtl:group-hover/btn:-translate-x-1",
        "motion-reduce:transition-none",
        className,
      )}
    >
      <span className="inline-block rtl:-scale-x-100">→</span>
    </span>
  );
}

export { buttonVariants };
