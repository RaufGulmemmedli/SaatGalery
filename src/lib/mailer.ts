import nodemailer from "nodemailer";
import { siteConfig } from "@/lib/config";

/**
 * E-poçt göndərmə — YALNIZ server. Gmail (və ya istənilən SMTP) ilə işləyir.
 * `SMTP_USER` və `SMTP_PASSWORD` təyin edilməyibsə göndərmə söndürülüdür və
 * "şifrəni unutdum" keçidi görünmür.
 */

function smtpPassword(): string {
  // Google tətbiq şifrəsini "abcd efgh ijkl mnop" kimi göstərir — boşluqlar atılır
  return (process.env.SMTP_PASSWORD ?? "").replace(/\s+/g, "");
}

export function mailConfigured(): boolean {
  return Boolean(process.env.SMTP_USER?.trim() && smtpPassword());
}

export async function sendMail(message: {
  to: string;
  subject: string;
  text: string;
  html: string;
}): Promise<void> {
  const user = process.env.SMTP_USER?.trim();
  const pass = smtpPassword();
  if (!user || !pass) throw new Error("SMTP təyin edilməyib");

  const port = Number(process.env.SMTP_PORT) || 465;
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
    port,
    secure: port === 465,
    auth: { user, pass },
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
  });

  try {
    await transport.sendMail({
      from: process.env.MAIL_FROM?.trim() || `"${siteConfig.name}" <${user}>`,
      ...message,
    });
  } finally {
    transport.close();
  }
}
