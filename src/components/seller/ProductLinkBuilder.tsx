"use client";

import { useMemo, useState } from "react";
import { Field, Input, Select } from "@/components/ui/Field";
import { slugify } from "@/lib/utils";
import { ShareActions } from "./ShareActions";

/** Satıcının linki ilə konkret saatın səhifəsinə aparan link düzəldir */
export function ProductLinkBuilder({
  baseLink,
  products,
}: {
  baseLink: string;
  products: { slug: string; label: string }[];
}) {
  const [query, setQuery] = useState("");
  const [slug, setSlug] = useState("");

  // slugify həm axtarışı, həm adı eyni formaya salır (ə/ı/İ fərqi mane olmur)
  const matches = useMemo(() => {
    const q = slugify(query);
    return q ? products.filter((p) => slugify(p.label).includes(q)) : products;
  }, [products, query]);

  const selected = matches.find((p) => p.slug === slug);

  return (
    <div className="flex flex-col gap-4">
      <Field label="Axtarış" htmlFor="share-search">
        <Input
          id="share-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Brend və ya model"
        />
      </Field>

      <Field label="Saat" htmlFor="share-product">
        <Select
          id="share-product"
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
          url={`${baseLink}?to=/product/${encodeURIComponent(selected.slug)}`}
          text={`${selected.label} — kredit sorğusu göndərin:`}
          label="Seçilmiş saatın linki"
        />
      )}
    </div>
  );
}
