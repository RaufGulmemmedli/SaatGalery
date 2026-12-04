"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { deleteRequestPermanently } from "@/server/credit/actions";
import { FormMessage } from "./FormMessage";
import { useRequestForm } from "./useRequestForm";

/** Müştərinin tələbi ilə sorğunun həmişəlik silinməsi — nömrə əl ilə yazılır */
export function DeleteRequestForm({
  requestId,
  requestNo,
}: {
  requestId: string;
  requestNo: string;
}) {
  const [typed, setTyped] = useState("");
  const { state, pending, formProps } = useRequestForm(deleteRequestPermanently);
  const matches = typed.trim().toUpperCase() === requestNo.toUpperCase();

  return (
    <form {...formProps} noValidate className="flex flex-col gap-3">
      <input type="hidden" name="requestId" value={requestId} />
      <p className="font-sans text-xs leading-relaxed text-muted">
        Müştəri silinməsini tələb etdikdə istifadə edin. Sorğu, əlaqə nömrələri, tarixçə və
        vəsiqənin hər iki şəkli həmişəlik silinir. Bunu geri qaytarmaq mümkün deyil. Müştərinin
        hesabı və digər sorğuları silinmir.
      </p>

      <Field
        label="Təsdiq üçün sorğu nömrəsini yazın"
        htmlFor="request-delete-confirm"
        error={state.errors?.confirm}
      >
        <Input
          id="request-delete-confirm"
          name="confirm"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={requestNo}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={40}
          invalid={Boolean(state.errors?.confirm)}
          className="text-base sm:text-sm"
        />
      </Field>

      <Button type="submit" variant="danger" disabled={pending || !matches} className="w-full">
        <Trash2 size={15} strokeWidth={1.5} />
        {pending ? "Silinir…" : "Sorğunu həmişəlik sil"}
      </Button>
      <FormMessage state={state} />
    </form>
  );
}
