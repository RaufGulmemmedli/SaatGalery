"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { saveRequestNote } from "@/server/credit/actions";
import type { RequestArea } from "@/server/credit/scope";
import { bakuTomorrowInput, toBakuInputValue } from "./format";
import { FormMessage } from "./FormMessage";
import { useRequestForm } from "./useRequestForm";

/** Zəng qeydi və "yenidən zəng et" xatırlatması */
export function NoteForm({
  area,
  requestId,
  hasReminder,
  closed,
}: {
  area: RequestArea;
  requestId: string;
  hasReminder: boolean;
  /** bağlanmış sorğuya yalnız qeyd yazılır, zəng vaxtı qoyulmur */
  closed: boolean;
}) {
  const [note, setNote] = useState("");
  const [when, setWhen] = useState("");
  const { state, pending, formProps } = useRequestForm(saveRequestNote);

  useEffect(() => {
    if (state.ok) {
      setNote("");
      setWhen("");
    }
  }, [state]);

  const quick = [
    { label: "1 saat sonra", value: () => toBakuInputValue(new Date(Date.now() + 3_600_000)) },
    { label: "Sabah 11:00", value: () => bakuTomorrowInput(11) },
    { label: "Sabah 16:00", value: () => bakuTomorrowInput(16) },
  ];

  return (
    <form {...formProps} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="area" value={area} />
      <input type="hidden" name="requestId" value={requestId} />

      <Field label="Zəng qeydi" htmlFor="request-note" error={state.errors?.note}>
        <Textarea
          id="request-note"
          name="note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={2000}
          placeholder="Danışığın nəticəsi…"
          invalid={Boolean(state.errors?.note)}
          className="text-base sm:text-sm"
        />
      </Field>

      {!closed && (
        <>
          <Field
            label="Yenidən zəng et"
            htmlFor="request-next-call"
            hint="Bakı vaxtı"
            error={state.errors?.nextCallAt}
          >
            <Input
              id="request-next-call"
              name="nextCallAt"
              type="datetime-local"
              value={when}
              onChange={(e) => setWhen(e.target.value)}
              invalid={Boolean(state.errors?.nextCallAt)}
              className="min-w-0 text-base sm:text-sm"
            />
          </Field>

          <div className="flex flex-wrap gap-2">
            {quick.map((q) => (
              <button
                key={q.label}
                type="button"
                onClick={() => setWhen(q.value())}
                className="border border-line px-3 py-2 font-sans text-xs text-charcoal transition-colors hover:border-gold hover:text-gold-deep"
              >
                {q.label}
              </button>
            ))}
          </div>
        </>
      )}

      {/* Enter düyməsi ilə göndərmədə bu, ilk submit düyməsi olmalıdır */}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Saxlanılır…" : "Yadda saxla"}
      </Button>

      {hasReminder && (
        <Button
          type="submit"
          name="intent"
          value="clear"
          variant="outline"
          size="sm"
          disabled={pending}
          className="w-full"
        >
          Xatırlatmanı sil
        </Button>
      )}
      <FormMessage state={state} />
    </form>
  );
}
