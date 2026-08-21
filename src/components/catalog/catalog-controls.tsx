"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import type { CatalogFacets, SortKey } from "@/lib/types";
import { formatPrice } from "@/lib/format";
import { EASE, transitions } from "@/lib/motion";
import { cn } from "@/lib/utils";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";

/**
 * Catalogue controls: search, sort, and the filter sheet.
 *
 * All state lives in the URL. That makes every view shareable and
 * back-button-correct, and it means the server does the filtering — the client
 * never holds a second copy of the catalogue. Updates are pushed through a
 * transition so the grid dims rather than blanking while the new set streams.
 */
export function CatalogControls({
  facets,
  total,
}: {
  facets: CatalogFacets;
  total: number;
}) {
  const { dict, L, locale, t } = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [sheetOpen, setSheetOpen] = useState(false);

  const [search, setSearch] = useState(params.get("q") ?? "");
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  /* --- URL helpers ------------------------------------------------------- */

  const commit = useCallback(
    (next: URLSearchParams) => {
      const query = next.toString();
      startTransition(() => {
        router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      });
    },
    [pathname, router],
  );

  const toggleValue = useCallback(
    (key: string, value: string) => {
      const next = new URLSearchParams(params.toString());
      const current = next.getAll(key);

      next.delete(key);
      const updated = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
      for (const v of updated) next.append(key, v);

      commit(next);
    },
    [params, commit],
  );

  const setValue = useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params.toString());
      if (value === null || value === "") next.delete(key);
      else next.set(key, value);
      commit(next);
    },
    [params, commit],
  );

  const clearAll = useCallback(() => {
    startTransition(() => router.replace(pathname, { scroll: false }));
    setSearch("");
  }, [pathname, router]);

  /* --- Debounced search -------------------------------------------------- */

  useEffect(() => {
    if (debounce.current) clearTimeout(debounce.current);

    // 320ms: long enough that typing "table" is one request, short enough that
    // the grid feels attached to the keyboard.
    debounce.current = setTimeout(() => {
      const current = params.get("q") ?? "";
      if (search === current) return;
      setValue("q", search || null);
    }, 320);

    return () => {
      if (debounce.current) clearTimeout(debounce.current);
    };
  }, [search, params, setValue]);

  /* --- Active filter chips ----------------------------------------------- */

  const active: { key: string; value: string; label: string }[] = [];
  for (const slug of params.getAll("categorie")) {
    const facet = facets.categories.find((c) => c.slug === slug);
    if (facet) active.push({ key: "categorie", value: slug, label: L(facet.name) });
  }
  for (const slug of params.getAll("couleur")) {
    const facet = facets.colors.find((c) => c.slug === slug);
    if (facet) active.push({ key: "couleur", value: slug, label: L(facet.name) });
  }
  for (const slug of params.getAll("matiere")) {
    const facet = facets.materials.find((m) => m.slug === slug);
    if (facet) active.push({ key: "matiere", value: slug, label: L(facet.name) });
  }
  for (const id of params.getAll("taille")) {
    const facet = facets.sizes.find((s) => s.id === id);
    if (facet) active.push({ key: "taille", value: id, label: L(facet.label) });
  }
  if (params.get("stock") === "1") {
    active.push({ key: "stock", value: "1", label: dict.catalog.inStockOnly });
  }

  const sort = (params.get("tri") as SortKey | null) ?? "relevance";

  const sortOptions: { value: SortKey; label: string }[] = [
    { value: "relevance", label: dict.catalog.sortRelevance },
    { value: "newest", label: dict.catalog.sortNewest },
    { value: "price_asc", label: dict.catalog.sortPriceAsc },
    { value: "price_desc", label: dict.catalog.sortPriceDesc },
  ];

  return (
    <div
      className={cn(
        "sticky top-16 z-40 -mx-[var(--spacing-gutter)] px-[var(--spacing-gutter)]",
        "border-b border-line bg-paper/92 backdrop-blur-xl lg:top-[4.5rem]",
        "transition-opacity duration-300",
        pending && "opacity-60",
      )}
      // Announces the result count as filters change.
      aria-busy={pending}
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-4 py-4">
        {/* --- Search ------------------------------------------------- */}
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <label htmlFor="catalog-search" className="sr-only">
            {dict.catalog.searchLabel}
          </label>
          <input
            id="catalog-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={dict.catalog.searchPlaceholder}
            className={cn(
              "w-full border-0 border-b border-line-strong bg-transparent pb-2 ps-6",
              "text-[0.9375rem] text-ink placeholder:text-mist",
              "transition-colors duration-200 focus:border-ink focus:outline-none",
            )}
          />
          <svg
            aria-hidden="true"
            width="13"
            height="13"
            viewBox="0 0 13 13"
            fill="none"
            className="pointer-events-none absolute start-0 top-1 text-mist"
          >
            <circle cx="5.5" cy="5.5" r="4.3" stroke="currentColor" strokeWidth="1.1" />
            <path d="M8.8 8.8L12 12" stroke="currentColor" strokeWidth="1.1" />
          </svg>
        </div>

        {/* --- Filter trigger ----------------------------------------- */}
        <button
          type="button"
          onClick={() => setSheetOpen(true)}
          className="label-eyebrow group/f flex items-center gap-2.5 text-ink"
          aria-label={dict.catalog.openFilters}
        >
          <span className="flex flex-col gap-[3px]" aria-hidden="true">
            <span className="h-px w-4 bg-current" />
            <span className="h-px w-4 bg-current transition-transform duration-300 group-hover/f:translate-x-1 rtl:group-hover/f:-translate-x-1" />
            <span className="h-px w-4 bg-current" />
          </span>
          {dict.catalog.filters}
          {active.length ? (
            <span className="numeral flex size-5 items-center justify-center rounded-full bg-ink text-[0.625rem] text-paper">
              {active.length}
            </span>
          ) : null}
        </button>

        {/* --- Sort ---------------------------------------------------- */}
        <div className="flex items-center gap-2.5">
          <label htmlFor="catalog-sort" className="label-eyebrow text-mist">
            {dict.catalog.sortBy}
          </label>
          <select
            id="catalog-sort"
            value={sort}
            onChange={(e) => setValue("tri", e.target.value === "relevance" ? null : e.target.value)}
            className="label-eyebrow cursor-pointer border-0 bg-transparent text-ink focus:outline-none"
          >
            {sortOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <p className="numeral label-meta ms-auto text-mist" aria-live="polite">
          {total === 1
            ? t(dict.catalog.resultCount, { count: total })
            : t(dict.catalog.resultCountPlural, { count: total })}
        </p>
      </div>

      {/* --- Active chips ---------------------------------------------- */}
      <AnimatePresence initial={false}>
        {active.length ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.32, ease: EASE.outQuint }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-2 pb-4">
              {active.map((chip) => (
                <motion.button
                  key={`${chip.key}-${chip.value}`}
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  transition={transitions.fast}
                  type="button"
                  onClick={() =>
                    chip.key === "stock"
                      ? setValue("stock", null)
                      : toggleValue(chip.key, chip.value)
                  }
                  className={cn(
                    "group/chip flex items-center gap-2 border border-line-strong px-3 py-1.5",
                    "text-[0.75rem] text-stone transition-colors duration-200",
                    "hover:border-ink hover:text-ink",
                  )}
                >
                  {chip.label}
                  <span aria-hidden="true" className="text-mist group-hover/chip:text-ink">
                    ×
                  </span>
                </motion.button>
              ))}

              <button
                type="button"
                onClick={clearAll}
                className="ms-1 text-[0.75rem] text-mist underline underline-offset-4 transition-colors hover:text-ink"
              >
                {dict.catalog.clearFilters}
              </button>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* --- Filter sheet ---------------------------------------------- */}
      <FilterSheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        facets={facets}
        params={params}
        toggleValue={toggleValue}
        setValue={setValue}
        clearAll={clearAll}
        total={total}
      />
    </div>
  );
}

/* ==========================================================================
   Filter sheet
   ========================================================================== */

function FilterSheet({
  open,
  onClose,
  facets,
  params,
  toggleValue,
  setValue,
  clearAll,
  total,
}: {
  open: boolean;
  onClose: () => void;
  facets: CatalogFacets;
  params: URLSearchParams;
  toggleValue: (key: string, value: string) => void;
  setValue: (key: string, value: string | null) => void;
  clearAll: () => void;
  total: number;
}) {
  const { dict, L, locale, isRtl, t } = useLocale();

  return (
    <Dialog.Root open={open} onOpenChange={(next) => (next ? null : onClose())}>
      <AnimatePresence>
        {open ? (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.32 }}
                className="fixed inset-0 z-90 bg-ink/30"
              />
            </Dialog.Overlay>

            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.div
                initial={{ x: isRtl ? "100%" : "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: isRtl ? "100%" : "-100%" }}
                transition={transitions.drawer}
                className={cn(
                  "fixed inset-y-0 z-100 flex w-full max-w-[24rem] flex-col bg-shell",
                  isRtl ? "end-0" : "start-0",
                )}
              >
                <header className="flex items-center justify-between border-b border-line px-7 py-6">
                  <Dialog.Title className="label-eyebrow">{dict.catalog.filters}</Dialog.Title>
                  <Dialog.Close
                    aria-label={dict.catalog.closeFilters}
                    className="-me-2 flex size-10 items-center justify-center text-stone transition-colors hover:text-ink"
                  >
                    <svg width="14" height="14" viewBox="0 0 15 15" fill="none" aria-hidden="true">
                      <path d="M1 1L14 14M14 1L1 14" stroke="currentColor" strokeWidth="1.2" />
                    </svg>
                  </Dialog.Close>
                </header>

                <div className="flex-1 overflow-y-auto overscroll-contain px-7 py-8">
                  <FilterGroup title={dict.catalog.category}>
                    {facets.categories.map((facet) => (
                      <FilterCheck
                        key={facet.id}
                        checked={params.getAll("categorie").includes(facet.slug)}
                        onChange={() => toggleValue("categorie", facet.slug)}
                        label={L(facet.name)}
                        count={facet.count}
                      />
                    ))}
                  </FilterGroup>

                  <FilterGroup title={dict.catalog.color}>
                    <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                      {facets.colors.map((facet) => {
                        const checked = params.getAll("couleur").includes(facet.slug);
                        return (
                          <button
                            key={facet.id}
                            type="button"
                            onClick={() => toggleValue("couleur", facet.slug)}
                            aria-pressed={checked}
                            className="group/sw flex items-center gap-2.5 py-1 text-start"
                          >
                            <span
                              className={cn(
                                "size-4 shrink-0 rounded-full border transition-all duration-200",
                                checked
                                  ? "border-ink ring-1 ring-ink ring-offset-2 ring-offset-shell"
                                  : "border-line-strong group-hover/sw:border-stone",
                              )}
                              style={{ backgroundColor: facet.hex }}
                            />
                            <span
                              className={cn(
                                "text-[0.875rem] transition-colors",
                                checked ? "text-ink" : "text-stone",
                              )}
                            >
                              {L(facet.name)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </FilterGroup>

                  <FilterGroup title={dict.catalog.material}>
                    {facets.materials.map((facet) => (
                      <FilterCheck
                        key={facet.id}
                        checked={params.getAll("matiere").includes(facet.slug)}
                        onChange={() => toggleValue("matiere", facet.slug)}
                        label={L(facet.name)}
                        count={facet.count}
                      />
                    ))}
                  </FilterGroup>

                  <FilterGroup title={dict.catalog.size}>
                    <div className="flex flex-wrap gap-2">
                      {facets.sizes.map((facet) => {
                        const checked = params.getAll("taille").includes(facet.id);
                        return (
                          <button
                            key={facet.id}
                            type="button"
                            onClick={() => toggleValue("taille", facet.id)}
                            aria-pressed={checked}
                            className={cn(
                              "numeral border px-3 py-2 text-[0.75rem] transition-colors duration-200",
                              checked
                                ? "border-ink bg-ink text-paper"
                                : "border-line-strong text-stone hover:border-ink hover:text-ink",
                            )}
                          >
                            {L(facet.label)}
                          </button>
                        );
                      })}
                    </div>
                  </FilterGroup>

                  <FilterGroup title={dict.catalog.price}>
                    <p className="numeral mb-4 text-[0.8125rem] text-mist">
                      {formatPrice(facets.priceRange.min, locale)} —{" "}
                      {formatPrice(facets.priceRange.max, locale)}
                    </p>
                    <div className="grid grid-cols-2 gap-4">
                      <PriceInput
                        label={dict.catalog.priceMin}
                        value={params.get("prixMin") ?? ""}
                        onCommit={(v) => setValue("prixMin", v)}
                      />
                      <PriceInput
                        label={dict.catalog.priceMax}
                        value={params.get("prixMax") ?? ""}
                        onCommit={(v) => setValue("prixMax", v)}
                      />
                    </div>
                  </FilterGroup>

                  <FilterGroup title={dict.catalog.availability} last>
                    <FilterCheck
                      checked={params.get("stock") === "1"}
                      onChange={() =>
                        setValue("stock", params.get("stock") === "1" ? null : "1")
                      }
                      label={dict.catalog.inStockOnly}
                    />
                  </FilterGroup>
                </div>

                <footer className="flex items-center gap-4 border-t border-line px-7 py-5">
                  <Button variant="link" size="inline" onClick={clearAll}>
                    {dict.catalog.clearFilters}
                  </Button>
                  <Button onClick={onClose} className="ms-auto">
                    {t(dict.catalog.resultCountPlural, { count: total })}
                  </Button>
                </footer>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}

function FilterGroup({
  title,
  children,
  last,
}: {
  title: string;
  children: React.ReactNode;
  last?: boolean;
}) {
  return (
    <section className={cn("pb-8", !last && "mb-8 border-b border-line")}>
      <h3 className="label-eyebrow mb-4 text-mist">{title}</h3>
      <div className="flex flex-col gap-2.5">{children}</div>
    </section>
  );
}

function FilterCheck({
  checked,
  onChange,
  label,
  count,
}: {
  checked: boolean;
  onChange: () => void;
  label: string;
  count?: number;
}) {
  return (
    <button
      type="button"
      onClick={onChange}
      aria-pressed={checked}
      className="group/fc flex items-center gap-3 py-1 text-start"
    >
      <span
        className={cn(
          "flex size-4 shrink-0 items-center justify-center border transition-colors duration-200",
          checked ? "border-ink bg-ink" : "border-line-strong group-hover/fc:border-stone",
        )}
      >
        <svg
          viewBox="0 0 16 16"
          className={cn(
            "size-3 text-paper transition-transform duration-200",
            checked ? "scale-100" : "scale-0",
          )}
          aria-hidden="true"
        >
          <path d="M3 8.2L6.4 11.5L13 4.8" stroke="currentColor" strokeWidth="1.7" fill="none" />
        </svg>
      </span>
      <span className={cn("flex-1 text-[0.875rem]", checked ? "text-ink" : "text-stone")}>
        {label}
      </span>
      {count !== undefined ? (
        <span className="numeral text-[0.75rem] text-mist">{count}</span>
      ) : null}
    </button>
  );
}

/** Price inputs commit on blur/Enter rather than per keystroke. */
function PriceInput({
  label,
  value,
  onCommit,
}: {
  label: string;
  value: string;
  onCommit: (value: string | null) => void;
}) {
  const [local, setLocal] = useState(value);

  useEffect(() => setLocal(value), [value]);

  const commit = () => {
    const clean = local.replace(/\D/g, "");
    onCommit(clean || null);
  };

  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[0.75rem] text-mist">{label}</span>
      <input
        type="text"
        inputMode="numeric"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        }}
        className={cn(
          "numeral w-full border-0 border-b border-line-strong bg-transparent pb-1.5",
          "text-[0.875rem] text-ink focus:border-ink focus:outline-none",
        )}
      />
    </label>
  );
}
