"use client";

import { useEffect, useState } from "react";
import type { CreditRequestStatus } from "@prisma/client";
import { Button } from "@/components/ui/Button";
import { Field, Select, Textarea } from "@/components/ui/Field";
import { REQUEST_STATUSES, STATUSES_NEEDING_REASON, STATUS_LABELS } from "@/lib/credit";
import { changeRequestStatus } from "@/server/credit/actions";
import type { RequestArea } from "@/server/credit/scope";
import { FormMessage } from "./FormMessage";
import { useRequestForm } from "./useRequestForm";

export function StatusForm({
  area,
  requestId,
  current,
}: {
  area: RequestArea;
  requestId: string;
  current: CreditRequestStatus;
}) {
  const [status, setStatus] = useState<CreditRequestStatus>(current);
  const [reason, setReason] = useState("");
  const { state, pending, formProps } = useRequestForm(changeRequestStatus);
  const needsReason = STATUSES_NEEDING_REASON.includes(status);

  useEffect(() => {
    setStatus(current);
    setReason("");
  }, [current]);

  return (
    <form {...formProps} className="flex flex-col gap-3">
      <input type="hidden" name="area" value={area} />
      <input type="hidden" name="requestId" value={requestId} />
      <input type="hidden" name="from" value={current} />

      <Field label="Yeni status" htmlFor="request-status">
        <Select
          id="request-status"
          name="status"
          value={status}
          onChange={(e) => setStatus(e.target.value as CreditRequestStatus)}
          className="text-base sm:text-sm"
        >
          {REQUEST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
              {s === current ? " (hazırkı)" : ""}
            </option>
          ))}
        </Select>
      </Field>

      {status !== current && (
        <Field
          label={needsReason ? "Səbəb" : "Qeyd (istəyə görə)"}
          htmlFor="request-reason"
          required={needsReason}
          error={state.errors?.reason}
        >
          <Textarea
            id="request-reason"
            name="reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            maxLength={500}
            required={needsReason}
            invalid={Boolean(state.errors?.reason)}
            className="min-h-20 text-base sm:text-sm"
          />
          {needsReason && (
            <p className="mt-1.5 font-sans text-xs text-muted">
              Səbəb müştərinin hesabında görünəcək — nəzakətli yazın.
            </p>
          )}
        </Field>
      )}

      <Button type="submit" size="md" disabled={pending || status === current} className="w-full">
        {pending ? "Saxlanılır…" : "Statusu dəyiş"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
