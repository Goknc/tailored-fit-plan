"use client";

import { useEffect } from "react";

/**
 * Vercel sayfaları ve API'yi ayrı sunucu işlevlerinde çalıştırabilir, ikisi de uyandırılır.
 * /consent oturum yoksa sorgu yapmadan yönlendirir, bu yüzden sayfalar için en ucuz adres.
 */
const TARGETS = ["/api/warm", "/consent"];

/** Sunucuyu ziyaretçi ana sayfayı okurken uyandırır. Sayfanın kendi yüklenmesi bitmeden başlamaz */
export function WarmServer() {
  useEffect(() => {
    const warm = () => {
      for (const url of TARGETS) fetch(url, { redirect: "manual", priority: "low", cache: "no-store" }).catch(() => {});
    };
    if (document.readyState === "complete") {
      warm();
      return;
    }
    window.addEventListener("load", warm, { once: true });
    return () => window.removeEventListener("load", warm);
  }, []);
  return null;
}
