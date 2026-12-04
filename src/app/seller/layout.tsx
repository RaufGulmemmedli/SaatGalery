import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Satıcı paneli", template: "%s | Satıcı paneli" },
  robots: { index: false, follow: false },
};

export default function SellerRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
