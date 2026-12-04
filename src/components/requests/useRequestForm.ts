"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { unstable_rethrow } from "next/navigation";
import type { RequestActionState } from "@/server/credit/actions";

type Action = (prev: RequestActionState, formData: FormData) => Promise<RequestActionState>;

const EMPTY: RequestActionState = {};

const OFFLINE: RequestActionState = {
  message:
    "Bağlantı alınmadı. Yazdığınız mətn silinməyib — interneti yoxlayıb yenidən cəhd edin " +
    "(dəyişiklik artıq saxlanmış ola bilər).",
};

/**
 * `useActionState` + `onSubmit`: React 19 `action` formanı hər cavabdan sonra
 * sıfırlayır — xəta olanda yazılan mətn itməsin deyə göndərmə əl ilə edilir.
 * Şəbəkə xətası da tutulur: əks halda error boundary formanı mətnlə birlikdə silərdi.
 */
export function useRequestForm(action: Action, confirmMessage?: () => string | null) {
  const safeAction: Action = async (prev, data) => {
    try {
      return await action(prev, data);
    } catch (error) {
      unstable_rethrow(error); // redirect / notFound öz yolu ilə getsin
      console.error(error);
      return OFFLINE;
    }
  };
  const [state, dispatch, pending] = useActionState(safeAction, EMPTY);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const question = confirmMessage?.();
    if (question && !window.confirm(question)) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const formData = new FormData(event.currentTarget, submitter);
    startTransition(() => dispatch(formData));
  }

  return { state, pending, formProps: { action: dispatch, onSubmit } };
}
