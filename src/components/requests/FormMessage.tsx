import type { RequestActionState } from "@/server/credit/actions";

export function FormMessage({ state }: { state: RequestActionState }) {
  if (!state.message) return null;
  return (
    <p
      role="status"
      className={`font-sans text-sm ${state.ok ? "text-emerald-700" : "text-red-600"}`}
    >
      {state.message}
    </p>
  );
}
