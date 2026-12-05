"use client";

import { useId, useMemo, useState } from "react";
import { Field, Input, Select } from "@/components/ui/Field";
import { slugify } from "@/lib/utils";
import { ShareActions } from "./ShareActions";

/** Konkret saat üçün link: mağaza səhifəsi (`shop`) və ya müraciət forması (`form`) */
export function ProductLinkBuilder({
  mode = "shop",
  baseLink,
  products,
}: {
  mode?: "shop" | "form";
  baseLink: string;
  products: { slug: string; label: string }[];
}) {
  const [query, setQuery] = useState("");
  const [slug, setSlug] = useState("");
  const id = useId();

  // slugify həm axtarışı, həm adı eyni formaya salır (ə/ı/İ fərqi mane olmur)
  const matches = useMemo(() => {
    const q = slugify(query);
    return q ? products.filter((p) => slugify(p.label).includes(q)) : products;
  }, [products, query]);

  const selected = matches.find((p) => p.slug === slug);

  return (
    <div className="flex flex-col gap-4">
      <Field label="Axtarış" htmlFor={`${id}-search`}>
        <Input
          id={`${id}-search`}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Brend və ya model"
        />
      </Field>

      <Field label="Saat" htmlFor={`${id}-product`}>
        <Select
          id={`${id}-product`}
          value={selected ? slug : ""}
          onChange={(e) => setSlug(e.target.value)}
        >
          <option value="">
            {matches.length ? `Saatı seçin (${matches.length})` : "Heç nə tapılmadı"}
          </option>
          {matches.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.label}
            </option>
          ))}
        </Select>
      </Field>

      {selected && (
        <ShareActions
          url={
            mode === "form"
              ? `${baseLink}?saat=${encodeURIComponent(selected.slug)}`
              : `${baseLink}?to=/product/${encodeURIComponent(selected.slug)}`
          }
          text={
            mode === "form"
              ? `${selected.label} — kredit müraciət forması:`
              : `${selected.label} — kredit sorğusu göndərin:`
          }
          label="Seçilmiş saatın linki"
        />
      )}
    </div>
  );
}
