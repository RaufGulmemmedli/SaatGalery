"use client";

import { startTransition, useActionState, type FormEvent } from "react";
import { saveSitePage, type AdminFormState } from "@/server/actions/admin";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";
import { t } from "@/lib/i18n";

const EMPTY: AdminFormState = {};

export function SitePageForm({
  slug,
  title,
  body,
  isDraft,
}: {
  slug: string;
  title: string;
  body: string;
  isDraft: boolean;
}) {
  const [state, formAction, pending] = useActionState(saveSitePage, EMPTY);

  // `onSubmit`: xəta olanda yazılan uzun mətn silinməsin
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending) return;
    const data = new FormData(e.currentTarget);
    startTransition(() => formAction(data));
  }

  return (
    <form action={formAction} onSubmit={submit} noValidate className="flex flex-col gap-4">
      <input type="hidden" name="slug" value={slug} />

      <Field
        label={t.admin.sitePages.pageTitle}
        htmlFor={`title-${slug}`}
        required
        error={state.errors?.title}
      >
        <Input id={`title-${slug}`} name="title" maxLength={200} defaultValue={title} />
      </Field>

      <Field
        label={t.admin.sitePages.body}
        htmlFor={`body-${slug}`}
        required
        error={state.errors?.body}
      >
        <Textarea id={`body-${slug}`} name="body" rows={16} maxLength={40000} defaultValue={body} />
      </Field>

      <Checkbox
        id={`draft-${slug}`}
        name="isDraft"
        defaultChecked={isDraft}
        label={t.admin.sitePages.isDraft}
      />

      {state.message && !pending && (
        <p
          role="status"
          className={`font-sans text-xs ${state.ok ? "text-emerald-700" : "text-red-600"}`}
        >
          {state.message}
        </p>
      )}

      <Button type="submit" disabled={pending} className="w-full sm:w-fit">
        {pending ? t.common.loading : t.common.save}
      </Button>
    </form>
  );
}
