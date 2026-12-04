"use client";

import { useActionState } from "react";
import { saveSitePage, type AdminFormState } from "@/server/actions/admin";
import { Checkbox, Field, Input, Textarea } from "@/components/ui/Field";
import { SubmitButton } from "./AdminUI";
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
  const [state, formAction] = useActionState(saveSitePage, EMPTY);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="slug" value={slug} />

      {state.message && (
        <p
          role="status"
          className={`font-sans text-xs ${state.ok ? "text-emerald-700" : "text-red-600"}`}
        >
          {state.message}
        </p>
      )}

      <Field label={t.admin.sitePages.pageTitle} htmlFor={`title-${slug}`} required>
        <Input id={`title-${slug}`} name="title" defaultValue={title} required />
      </Field>

      <Field label={t.admin.sitePages.body} htmlFor={`body-${slug}`} required>
        <Textarea id={`body-${slug}`} name="body" rows={12} defaultValue={body} required />
      </Field>

      <Checkbox
        id={`draft-${slug}`}
        name="isDraft"
        defaultChecked={isDraft}
        label={t.admin.sitePages.isDraft}
      />

      <SubmitButton className="w-fit">{t.common.save}</SubmitButton>
    </form>
  );
}
