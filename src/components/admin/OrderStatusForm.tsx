"use client";

import { useActionState } from "react";
import { updateOrderStatus, type AdminFormState } from "@/server/actions/admin";
import { Select } from "@/components/ui/Field";
import { SubmitButton } from "./AdminUI";
import { ORDER_STATUSES } from "@/lib/validators";
import { t } from "@/lib/i18n";

const EMPTY: AdminFormState = {};

export function OrderStatusForm({
  orderId,
  current,
}: {
  orderId: string;
  current: string;
}) {
  const [state, formAction] = useActionState(updateOrderStatus, EMPTY);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="orderId" value={orderId} />
      <label htmlFor="status" className="label-muted">
        {t.admin.orders.changeStatus}
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <Select id="status" name="status" defaultValue={current} className="max-w-56 py-2.5">
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t.orderStatus[s]}
            </option>
          ))}
        </Select>
        <SubmitButton variant="outline" size="sm">
          {t.common.save}
        </SubmitButton>
      </div>
      {state.message && (
        <p
          role="status"
          className={`font-sans text-xs ${state.ok ? "text-emerald-700" : "text-red-600"}`}
        >
          {state.message}
        </p>
      )}
      <p className="font-sans text-[10px] leading-relaxed text-muted">
        {t.admin.orders.restockNotice}
      </p>
    </form>
  );
}
