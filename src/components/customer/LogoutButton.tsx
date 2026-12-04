"use client";

import { useFormStatus } from "react-dom";
import { LogOut } from "lucide-react";
import { logoutCustomer } from "@/server/actions/customer";
import { Button } from "@/components/ui/Button";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="outline" size="sm" disabled={pending}>
      <LogOut size={14} strokeWidth={1.4} />
      {pending ? "Gözləyin…" : "Çıxış"}
    </Button>
  );
}

export function LogoutButton() {
  return (
    <form action={logoutCustomer}>
      <Submit />
    </form>
  );
}
