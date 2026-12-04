import { permanentRedirect } from "next/navigation";

/** Sayt kredit sorğusu modelinə keçib — ayrıca çatdırılma səhifəsi yoxdur. */
export default function Page(): never {
  permanentRedirect("/terms");
}
