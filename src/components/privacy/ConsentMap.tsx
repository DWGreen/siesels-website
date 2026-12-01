"use client";

import { useEffect, useState } from "react";
import * as CookieConsent from "vanilla-cookieconsent";

export default function ConsentMap({ name, query }: { name: string; query: string }) {
  const [allowed, setAllowed] = useState(false);
  const [gpc, setGpc] = useState(false);
  useEffect(() => {
    const browserGpc = () =>
      (navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true;
    let pending: AbortController | undefined;
    const update = async () => {
      pending?.abort();
      pending = new AbortController();
      const { signal } = pending;
      setAllowed(false);
      if (browserGpc()) {
        setGpc(true);
        return;
      }
      try {
        const response = await fetch("/api/privacy/gpc", {
          signal,
          cache: "no-store",
          credentials: "omit",
        });
        if (!response.ok) return;
        const headerGpc = await response.json();
        if (signal.aborted || typeof headerGpc !== "boolean") return;
        const gpcEnabled = headerGpc || browserGpc();
        setGpc(gpcEnabled);
        setAllowed(!gpcEnabled && CookieConsent.acceptedCategory("maps"));
      } catch {
        // Keep optional maps off if the signal cannot be confirmed.
      }
    };
    update();
    window.addEventListener("cc:onConsent", update);
    window.addEventListener("cc:onChange", update);
    window.addEventListener("pageshow", update);
    window.addEventListener("focus", update);
    return () => {
      pending?.abort();
      window.removeEventListener("cc:onConsent", update);
      window.removeEventListener("cc:onChange", update);
      window.removeEventListener("pageshow", update);
      window.removeEventListener("focus", update);
    };
  }, []);

  if (gpc) {
    return <p role="status">Global Privacy Control honored. Optional maps are off.</p>;
  }

  const size = "h-[240px] w-full sm:h-[350px] md:h-[400px]";
  if (!allowed) {
    return <div className={`${size} flex flex-col items-center justify-center gap-4 bg-neutral-100 p-6 text-center text-brand-black`}>
      <p>Google Maps is blocked until you allow optional map cookies. You can still use the address and directions link below.</p>
      <button type="button" onClick={() => CookieConsent.showPreferences()} className="min-h-11 border-2 border-brand-black px-5 py-2 font-bold underline underline-offset-4">Manage map consent</button>
    </div>;
  }
  return <iframe title={`Map of ${name}`} src={`https://www.google.com/maps?q=${query}&output=embed`} className={size} loading="lazy" referrerPolicy="no-referrer" allowFullScreen />;
}
