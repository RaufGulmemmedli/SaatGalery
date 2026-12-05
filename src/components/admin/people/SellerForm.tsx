"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createSeller, updateSeller, type PeopleFormState } from "@/server/actions/admin-people";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { SELLER_CODE_PATTERN } from "@/lib/seller-code";
import { slugify } from "@/lib/utils";
import { t } from "@/lib/i18n";
import { CopyButton } from "./CopyButton";
import { FormMessage, keepValues, randomPassword } from "./form-utils";

type Initial = { id: string; fullName: string; email: string; phone: string | null; code: string };

const EMPTY: PeopleFormState = {};
const CONTROL = "bg-cream text-base sm:text-sm";

/** Ad və soyaddan boş olan link kodu təklif edir */
function suggestCode(name: string, taken: Set<string>): string {
  let base = slugify(name).slice(0, 26).replace(/-+$/, "");
  if (!base) return "";
  if (!SELLER_CODE_PATTERN.test(base)) base = `${base}-satici`;
  let code = base;
  for (let n = 2; taken.has(code); n++) code = `${base}-${n}`;
  return code;
}

export function SellerForm({
  seller,
  takenCodes = [],
  origin,
  codeLocked = false,
}: {
  /** Verilibsə redaktə, yoxdursa yeni hesab */
  seller?: Initial;
  takenCodes?: string[];
  origin: string;
  /** Link artıq açılıbsa kod dəyişdirilmir (server də rədd edir) */
  codeLocked?: boolean;
}) {
  const [round, setRound] = useState(0);
  return (
    <SellerFields
      key={round}
      seller={seller}
      takenCodes={takenCodes}
      origin={origin}
      codeLocked={codeLocked}
      onAnother={() => setRound((n) => n + 1)}
    />
  );
}

function SellerFields({
  seller,
  takenCodes,
  origin,
  codeLocked,
  onAnother,
}: {
  seller?: Initial;
  takenCodes: string[];
  origin: string;
  codeLocked: boolean;
  onAnother: () => void;
}) {
  const [state, dispatch, pending] = useActionState(seller ? updateSeller : createSeller, EMPTY);
  const [name, setName] = useState(seller?.fullName ?? "");
  const [code, setCode] = useState(seller?.code ?? "");
  const [codeTouched, setCodeTouched] = useState(Boolean(seller));
  const [password, setPassword] = useState("");

  const taken = new Set(takenCodes);
  const errors = state.errors ?? {};

  if (state.created) {
    const { id, email, code: createdCode } = state.created;
    const details = [
      `Satıcı girişi: ${origin}/seller/login`,
      `E-poçt: ${email}`,
      `Şifrə: ${password}`,
      `Satış linkiniz: ${origin}/s/${createdCode}`,
    ].join("\n");

    return (
      <div className="flex flex-col gap-4">
        <FormMessage state={state} />
        <p className="font-sans text-xs leading-relaxed text-muted">
          Bu məlumatları satıcıya göndərin. Şifrə bu səhifədən çıxdıqdan sonra bir daha
          göstərilməyəcək.
        </p>
        <pre className="whitespace-pre-wrap break-all border border-line bg-sand p-4 font-sans text-sm leading-relaxed">
          {details}
        </pre>
        <div className="flex flex-wrap gap-2">
          <CopyButton text={details} label="Məlumatları kopyala" />
          <ButtonLink href={`/admin/sellers/${id}`} size="sm">
            Satıcının səhifəsi
          </ButtonLink>
          <Button type="button" variant="ghost" size="sm" onClick={onAnother}>
            Daha bir satıcı
          </Button>
        </div>
      </div>
    );
  }

  return (
    <form action={dispatch} onSubmit={keepValues(dispatch)} className="flex flex-col gap-5">
      {seller && <input type="hidden" name="id" value={seller.id} />}
      <FormMessage state={state} />

      <Field label="Ad və soyad" htmlFor="fullName" required error={errors.fullName}>
        <Input
          id="fullName"
          name="fullName"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (!codeTouched) setCode(suggestCode(e.target.value, taken));
          }}
          autoComplete="off"
          maxLength={120}
          required
          invalid={Boolean(errors.fullName)}
          className={CONTROL}
        />
      </Field>

      <Field label="E-poçt (giriş üçün)" htmlFor="email" required error={errors.email}>
        <Input
          id="email"
          name="email"
          type="email"
          defaultValue={seller?.email}
          autoComplete="off"
          autoCapitalize="none"
          required
          invalid={Boolean(errors.email)}
          className={CONTROL}
        />
      </Field>

      <Field label="Telefon" htmlFor="phone" hint={t.checkout.phoneHint} error={errors.phone}>
        <Input
          id="phone"
          name="phone"
          type="tel"
          defaultValue={seller?.phone ?? ""}
          autoComplete="off"
          invalid={Boolean(errors.phone)}
          className={CONTROL}
        />
      </Field>

      <Field label="Link kodu" htmlFor="code" required error={errors.code}>
        <Input
          id="code"
          name="code"
          value={code}
          onChange={(e) => {
            setCodeTouched(true);
            setCode(e.target.value.toLowerCase().replace(/\s/g, "-"));
          }}
          autoComplete="off"
          autoCapitalize="none"
          maxLength={30}
          required
          readOnly={codeLocked}
          invalid={Boolean(errors.code)}
          className={codeLocked ? `${CONTROL} text-muted` : CONTROL}
        />
        <p className="mt-1.5 break-all font-sans text-[0.75rem] text-muted">
          {origin}/s/{code || "…"}
        </p>
        {codeLocked && (
          <p className="mt-1.5 font-sans text-[0.75rem] text-muted">
            Link artıq açılıb, ona görə kod dəyişdirilmir: paylaşılmış link və QR kodlar işləməlidir.
          </p>
        )}
        {seller && !codeLocked && code !== seller.code && (
          <p className="mt-1.5 font-sans text-[0.75rem] text-amber-800">
            Diqqət: kod dəyişəndə satıcının əvvəl paylaşdığı link işləməyəcək.
          </p>
        )}
      </Field>

      {!seller && (
        <Field label="İlkin şifrə" htmlFor="password" required error={errors.password}>
          <div className="flex gap-2">
            <Input
              id="password"
              name="password"
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              autoCapitalize="none"
              spellCheck={false}
              minLength={8}
              maxLength={72}
              required
              invalid={Boolean(errors.password)}
              className={`min-w-0 flex-1 ${CONTROL}`}
            />
            <Button
              type="button"
              variant="outline"
              className="h-auto shrink-0 px-3"
              onClick={() => setPassword(randomPassword())}
            >
              Yarat
            </Button>
          </div>
          <p className="mt-1.5 font-sans text-[0.75rem] text-muted">
            Ən azı 8 simvol. Satıcı sonradan öz profilindən dəyişə bilər.
          </p>
        </Field>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? t.common.loading : seller ? t.common.save : "Satıcı yarat"}
        </Button>
        {!seller && (
          <Link
            href="/admin/sellers"
            className="font-sans text-[0.6875rem] uppercase tracking-[0.16em] text-muted hover:text-ink"
          >
            {t.common.cancel}
          </Link>
        )}
      </div>
    </form>
  );
}
