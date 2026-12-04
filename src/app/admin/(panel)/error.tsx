"use client";

import { ErrorScreen, type ErrorBoundaryProps } from "@/components/requests/ErrorScreen";

/** Admin səhifələrinin xətaları — panel menyusu yerində qalır */
export default function AdminPanelError(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} />;
}
