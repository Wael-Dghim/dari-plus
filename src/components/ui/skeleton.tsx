import { cn } from "@/lib/utils";

/**
 * Loading placeholders.
 *
 * The `skeleton` utility (globals.css) is a warm canvas field crossed slowly by
 * a sheen of light — not a grey box blinking on a 1s loop. It shares the page's
 * palette, so a loading catalogue looks like the catalogue arriving rather than
 * like a broken page.
 */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton", className)} aria-hidden="true" />;
}

/** Mirrors ProductCard's proportions so the grid doesn't reflow on load. */
export function ProductCardSkeleton({ index = 0 }: { index?: number }) {
  return (
    <div
      className="flex flex-col gap-4"
      style={{ animationDelay: `${index * 90}ms` }}
      aria-hidden="true"
    >
      <Skeleton className="aspect-4/5 w-full" />
      <div className="flex flex-col gap-2.5 pt-1">
        <Skeleton className="h-2.5 w-20" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-24" />
      </div>
    </div>
  );
}

export function ProductGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-6 gap-y-14 lg:grid-cols-3 lg:gap-x-10 lg:gap-y-20">
      {Array.from({ length: count }, (_, i) => (
        <ProductCardSkeleton key={i} index={i} />
      ))}
    </div>
  );
}

export function ProductDetailSkeleton() {
  return (
    <div className="grid gap-12 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
      <div className="flex flex-col gap-3">
        <Skeleton className="aspect-4/5 w-full" />
        <div className="grid grid-cols-4 gap-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="aspect-square" />
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-8 pt-4">
        <Skeleton className="h-2.5 w-24" />
        <Skeleton className="h-12 w-3/4" />
        <Skeleton className="h-5 w-32" />
        <div className="flex flex-col gap-3 pt-4">
          <Skeleton className="h-2.5 w-20" />
          <div className="flex gap-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-28" />
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <Skeleton className="h-2.5 w-20" />
          <div className="flex gap-3">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="size-11 rounded-full" />
            ))}
          </div>
        </div>
        <Skeleton className="mt-4 h-14 w-full" />
      </div>
    </div>
  );
}
