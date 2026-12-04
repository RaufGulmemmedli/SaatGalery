"use client";

import { ErrorScreen, type ErrorBoundaryProps } from "@/components/requests/ErrorScreen";

export default function SellerError(props: ErrorBoundaryProps) {
  return <ErrorScreen {...props} />;
}
