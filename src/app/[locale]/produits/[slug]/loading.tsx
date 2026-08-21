import { ProductDetailSkeleton } from "@/components/ui/skeleton";

export default function ProductLoading() {
  return (
    <div className="shell-gutter pt-28 pb-24 lg:pt-40" aria-busy="true">
      <ProductDetailSkeleton />
    </div>
  );
}
