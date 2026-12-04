import { Container } from "@/components/ui/Section";
import { Skeleton } from "@/components/ui/Primitives";

/** Bütün sayt səhifələri üçün ortaqdır — ona görə neytral skeleton. */
export default function Loading() {
  return (
    <Container className="min-h-[70svh] pb-20 pt-32 sm:pt-40">
      <p className="sr-only" role="status">
        Yüklənir…
      </p>
      <Skeleton className="mb-4 h-3 w-28" />
      <Skeleton className="mb-10 h-11 w-72 max-w-full" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    </Container>
  );
}
