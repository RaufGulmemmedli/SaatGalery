"use client";

import { useActionState, useState } from "react";
import {
  moveSellerRequests,
  resetCustomerPassword,
  resetSellerPassword,
  setCustomerActive,
  setSellerActive,
  type PeopleFormState,
} from "@/server/actions/admin-people";
import { Button } from "@/components/ui/Button";
import { Checkbox, Field, Input, Select } from "@/components/ui/Field";
import { t } from "@/lib/i18n";
import { CopyButton } from "./CopyButton";
import { FormMessage, keepValues, randomPassword } from "./form-utils";

const EMPTY: PeopleFormState = {};

type Kind = "seller" | "customer";

/* ------------------------------------------------------------ şifrə yeniləmə */

export function PasswordResetForm({
  kind,
  id,
  loginLines,
}: {
  kind: Kind;
  id: string;
  /** Kopyalanacaq giriş məlumatı (şifrə sonda əlavə olunur) */
  loginLines: string[];
}) {
  const [state, dispatch, pending] = useActionState(
    kind === "seller" ? resetSellerPassword : resetCustomerPassword,
    EMPTY,
  );
  const [password, setPassword] = useState("");
  const [saved, setSaved] = useState("");
  const error = state.errors?.password;

  return (
    <form
      action={dispatch}
      onSubmit={(e) => {
        setSaved(password);
        keepValues(dispatch)(e);
      }}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="id" value={id} />
      <FormMessage state={state} />

      <Field label="Yeni şifrə" htmlFor="new-password" required error={error}>
        <div className="flex gap-2">
          <Input
            id="new-password"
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
            invalid={Boolean(error)}
            className="min-w-0 flex-1 text-base sm:text-sm"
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
      </Field>

      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? t.common.loading : "Şifrəni yenilə"}
        </Button>
        {state.ok && saved && saved === password && (
          <CopyButton
            text={[...loginLines, `Şifrə: ${saved}`].join("\n")}
            label="Giriş məlumatını kopyala"
          />
        )}
      </div>
    </form>
  );
}

/* ----------------------------------------------------------- aktiv / deaktiv */

export function ActiveToggleForm({
  kind,
  id,
  active,
  name,
}: {
  kind: Kind;
  id: string;
  active: boolean;
  name: string;
}) {
  const [state, formAction, pending] = useActionState(
    kind === "seller" ? setSellerActive : setCustomerActive,
    EMPTY,
  );

  const question = !active
    ? `${name} — hesab aktiv edilsin?`
    : kind === "seller"
      ? `${name} — satıcı deaktiv edilsin? O, panelə daxil ola bilməyəcək və linki yeni sorğu qəbul etməyəcək.`
      : `${name} — müştəri deaktiv edilsin? O, hesabına daxil ola bilməyəcək.`;

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!window.confirm(question)) e.preventDefault();
      }}
      className="flex flex-col items-start gap-3"
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="active" value={active ? "0" : "1"} />
      <FormMessage state={state} />
      <Button type="submit" size="sm" variant={active ? "danger" : "gold"} disabled={pending}>
        {pending ? t.common.loading : active ? "Deaktiv et" : "Aktiv et"}
      </Button>
    </form>
  );
}

/* ------------------------------------------------------ sorğuların köçürülməsi */

export function MoveRequestsForm({
  fromId,
  openCount,
  customerCount,
  sellers,
  sellerActive,
}: {
  fromId: string;
  openCount: number;
  customerCount: number;
  /** Aktiv satıcılar (özü istisna) */
  sellers: { id: string; fullName: string }[];
  sellerActive: boolean;
}) {
  const [state, dispatch, pending] = useActionState(moveSellerRequests, EMPTY);
  const [target, setTarget] = useState("");
  // İşdən çıxan (deaktiv) satıcının müştəriləri də adətən köçürülür
  const [moveCustomers, setMoveCustomers] = useState(!sellerActive);
  const nothing = openCount === 0 && (!moveCustomers || customerCount === 0);

  return (
    <form
      action={dispatch}
      onSubmit={(e) => {
        const to =
          target === "none"
            ? "Təyin edilməyib"
            : (sellers.find((s) => s.id === target)?.fullName ?? "");
        const customers = moveCustomers ? ` və ${customerCount} müştəri` : "";
        if (!window.confirm(`${openCount} açıq sorğu${customers} → ${to}. Davam edilsin?`)) {
          e.preventDefault();
          return;
        }
        keepValues(dispatch)(e);
      }}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="fromId" value={fromId} />
      <p className="font-sans text-xs leading-relaxed text-muted">
        Açıq sorğu: <strong className="text-ink">{openCount}</strong>. Bağlanmış sorğular
        (rəsmiləşdirilmiş, rədd və ləğv edilmiş) bu satıcının statistikasında qalır.
      </p>
      <FormMessage state={state} />

      <Field label="Kimə köçürülsün" htmlFor="toId" required error={state.errors?.toId}>
        <Select
          id="toId"
          name="toId"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          required
          className="text-base sm:text-sm"
        >
          <option value="" disabled>
            Seçin
          </option>
          {sellers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.fullName}
            </option>
          ))}
          <option value="none">Təyin edilməyib (admin sonra bölüşdürəcək)</option>
        </Select>
      </Field>

      <Checkbox
        id="moveCustomers"
        name="moveCustomers"
        checked={moveCustomers}
        onChange={(e) => setMoveCustomers(e.target.checked)}
        label={`Müştəriləri də köçür (${customerCount}) — sonradan başqa satıcı linki açmasalar, növbəti sorğuları seçdiyiniz yerə düşəcək`}
      />

      <Button
        type="submit"
        size="sm"
        variant="outline"
        className="w-fit"
        disabled={pending || nothing}
      >
        {pending ? t.common.loading : "Köçür"}
      </Button>
    </form>
  );
}
