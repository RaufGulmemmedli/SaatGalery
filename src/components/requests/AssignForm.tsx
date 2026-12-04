"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Field";
import { assignRequestSeller } from "@/server/credit/actions";
import type { SellerOption } from "@/server/credit/queries";
import { FormMessage } from "./FormMessage";
import { useRequestForm } from "./useRequestForm";

export function AssignForm({
  requestId,
  current,
  sellers,
}: {
  requestId: string;
  current: string | null;
  sellers: SellerOption[];
}) {
  const [sellerId, setSellerId] = useState(current ?? "");
  const { state, pending, formProps } = useRequestForm(assignRequestSeller);

  useEffect(() => setSellerId(current ?? ""), [current]);

  return (
    <form {...formProps} className="flex flex-col gap-3">
      <input type="hidden" name="requestId" value={requestId} />
      <Field label="Satıcı" htmlFor="request-seller">
        <Select
          id="request-seller"
          name="sellerId"
          value={sellerId}
          onChange={(e) => setSellerId(e.target.value)}
          className="text-base sm:text-sm"
        >
          <option value="">Təyin edilməyib</option>
          {sellers
            .filter((s) => s.isActive || s.id === current)
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName}
                {s.isActive ? "" : " (deaktiv)"}
              </option>
            ))}
        </Select>
      </Field>
      <Button
        type="submit"
        variant="outline"
        disabled={pending || sellerId === (current ?? "")}
        className="w-full"
      >
        {pending ? "Saxlanılır…" : "Təyin et"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
