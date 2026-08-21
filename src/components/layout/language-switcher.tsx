"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import type { Locale } from "@/lib/types";
import { LOCALE_COOKIE, switchLocalePath } from "@/i18n/config";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";

/**
 * FR | AR switch.
 *
 * Swaps the locale segment in place, preserving the rest of the path and the
 * query string — switching language on a filtered catalogue keeps the filters,
 * and on a product page keeps the product. The choice is written to a
 * long-lived cookie so the next visit opens in the same language.
 */
export function LanguageSwitcher({
  className,
  variant = "inline",
}: {
  className?: string;
  variant?: "inline" | "stacked";
}) {
  const { locale, dict } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const search = useSearchParams();
  const [pending, startTransition] = useTransition();

  const go = (next: Locale) => {
    if (next === locale) return;

    // A year is long enough to be a real preference and short enough to expire
    // if someone's circumstances change.
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;

    const query = search.toString();
    const target = switchLocalePath(pathname, next) + (query ? `?${query}` : "");

    startTransition(() => {
      router.push(target);
      router.refresh();
    });
  };

  const options: { code: Locale; label: string }[] = [
    { code: "fr", label: "FR" },
    { code: "ar", label: "AR" },
  ];

  return (
    <div
      className={cn(
        "flex items-center",
        variant === "stacked" ? "gap-5" : "gap-2.5",
        pending && "opacity-60",
        className,
      )}
      role="group"
      aria-label={dict.a11y.selectLanguage}
    >
      {options.map((option, i) => (
        <span key={option.code} className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => go(option.code)}
            aria-current={option.code === locale ? "true" : undefined}
            lang={option.code}
            className={cn(
              "label-eyebrow relative py-1 transition-opacity duration-200",
              // The active language is stated by weight and a rule, not colour
              // alone — this control sits on both light and dark grounds.
              option.code === locale
                ? "opacity-100 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:bg-current"
                : "opacity-45 hover:opacity-80",
            )}
          >
            {option.label}
          </button>
          {i === 0 && variant === "inline" ? (
            <span aria-hidden="true" className="text-[0.6875rem] opacity-30">
              |
            </span>
          ) : null}
        </span>
      ))}
    </div>
  );
}
