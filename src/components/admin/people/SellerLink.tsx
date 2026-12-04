import QRCode from "qrcode";
import { Download } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { CopyButton } from "./CopyButton";

/** Satıcının şəxsi linki: kopyalama və QR kod */
export async function SellerLink({ origin, code }: { origin: string; code: string }) {
  const url = `${origin}/s/${code}`;
  const qr = await QRCode.toDataURL(url, { width: 640, margin: 2, errorCorrectionLevel: "M" });

  return (
    <div className="flex flex-col items-start gap-4">
      <p className="w-full break-all border border-line bg-sand px-4 py-3 font-sans text-sm">{url}</p>
      <CopyButton text={url} label="Linki kopyala" />
      {/* data: URL — next/image optimizasiyası tələb olunmur */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={qr}
        alt={`QR kod: ${url}`}
        width={192}
        height={192}
        className="size-48 border border-line"
      />
      <a href={qr} download={`satici-${code}-qr.png`} className={buttonClass("ghost", "sm", "px-0")}>
        <Download size={13} strokeWidth={1.4} />
        QR kodu yüklə
      </a>
    </div>
  );
}
