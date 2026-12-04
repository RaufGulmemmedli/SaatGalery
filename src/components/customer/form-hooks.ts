"use client";

import { useEffect, useState } from "react";

/** Giriş ↔ qeydiyyat keçidində nömrə URL-ə yox, sessionStorage-ə yazılır. */
const PHONE_KEY = "sg-auth-phone";

export function useCarriedPhone() {
  const [phone, setPhone] = useState("");

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(PHONE_KEY);
      if (saved) {
        setPhone((current) => current || saved);
        sessionStorage.removeItem(PHONE_KEY);
      }
    } catch {
      /* yaddaş bağlıdırsa sahə sadəcə boş qalır */
    }
  }, []);

  const carry = () => {
    try {
      if (phone) sessionStorage.setItem(PHONE_KEY, phone);
    } catch {
      /* vacib deyil */
    }
  };

  return [phone, setPhone, carry] as const;
}

/**
 * `?expired=1` middleware-ə köhnə cookie-ni silmək üçündür. Forma göndəriləndə
 * ünvanda qalsa, silmə əmri yeni sessiya cookie-si ilə toqquşa bilər — ona görə
 * səhifə açılandan sonra ünvandan çıxarılır.
 */
export function useDropExpiredParam(expired: boolean) {
  useEffect(() => {
    if (!expired) return;
    // Next router history-ni öz effektində bağlayır — ondan sonra işləsin.
    const timer = window.setTimeout(() => {
      const url = new URL(window.location.href);
      url.searchParams.delete("expired");
      window.history.replaceState(null, "", url.pathname + url.search);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [expired]);
}
