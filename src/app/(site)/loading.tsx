import { Container } from "@/components/ui/Section";
import { ProductGridSkeleton, Skeleton } from "@/components/ui/Primitives";

export default function Loading() {
  return (
    <Container className="pb-20 pt-36">
      <Skeleton className="mb-4 h-3 w-28" />
      <Skeleton className="mb-12 h-12 w-72 max-w-full" />
      <ProductGridSkeleton count={8} />
    </Container>
  );
}
