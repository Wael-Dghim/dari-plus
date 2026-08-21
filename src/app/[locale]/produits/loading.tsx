import { ProductGridSkeleton, Skeleton } from "@/components/ui/skeleton";

/** Catalogue loading state — mirrors the real layout so nothing shifts on arrival. */
export default function CatalogLoading() {
  return (
    <div className="shell-gutter pt-32 pb-24 lg:pt-44" aria-busy="true">
      <div className="mb-12 flex flex-col gap-6 lg:mb-16">
        <Skeleton className="h-2.5 w-24" />
        <Skeleton className="h-14 w-72" />
      </div>
      <div className="border-b border-line py-4">
        <Skeleton className="h-6 w-full max-w-md" />
      </div>
      <div className="mt-14 lg:mt-20">
        <ProductGridSkeleton count={6} />
      </div>
    </div>
  );
}
