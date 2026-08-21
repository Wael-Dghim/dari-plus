import { Skeleton } from "@/components/ui/skeleton";

/** Generic route loading state: a quiet, full-height field rather than a spinner. */
export default function Loading() {
  return (
    <div className="shell-gutter pt-32 pb-24 lg:pt-44" aria-busy="true">
      <span className="sr-only">Chargement</span>
      <div className="flex flex-col gap-6">
        <Skeleton className="h-2.5 w-24" />
        <Skeleton className="h-16 w-full max-w-xl" />
        <Skeleton className="h-4 w-full max-w-md" />
      </div>
      <div className="mt-16 grid gap-8 lg:grid-cols-2">
        <Skeleton className="aspect-4/5 w-full" />
        <div className="flex flex-col gap-5 pt-6">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="mt-6 h-12 w-full" />
        </div>
      </div>
    </div>
  );
}
