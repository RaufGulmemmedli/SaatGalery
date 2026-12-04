import type { Metadata } from "next";
import { SitePageView } from "@/components/content/SitePageView";
import { t } from "@/lib/i18n";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: t.pages.shippingTitle,
};

export default function Page() {
  return <SitePageView slug="shipping" />;
}
