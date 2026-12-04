import Image from "next/image";
import { cn } from "@/lib/utils";
import { WatchIllustration } from "@/components/watch/WatchIllustration";

/**
 * Məhsul şəkli. Real foto varsa next/image ilə optimallaşdırılmış şəkil,
 * yoxdursa neytral vektor illüstrasiya göstərilir (foto kimi təqdim edilmir).
 */
export function ProductImage({
  src,
  alt,
  dialColor,
  caseMaterial,
  seed = 0,
  sizes = "(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw",
  priority = false,
  className,
}: {
  src: string | null;
  alt: string;
  dialColor?: string | null;
  caseMaterial?: string | null;
  seed?: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
}) {
  if (src) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn("object-cover", className)}
      />
    );
  }

  return (
    <div className={cn("flex h-full w-full items-center justify-center p-6", className)}>
      <WatchIllustration
        dialColor={dialColor}
        caseMaterial={caseMaterial}
        seed={seed}
        uid={`pi-${seed}-${alt.length}`}
        className="max-h-full"
      />
    </div>
  );
}

/** Slug-dan sabit seed — eyni məhsul hər səhifədə eyni görünsün */
export function seedFromSlug(slug: string): number {
  let h = 0;
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) % 9973;
  return h;
}
