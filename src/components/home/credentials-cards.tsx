"use client";

import { useEffect, useState } from "react";
import { Link } from "@/i18n/navigation";
import { IconFile, IconSeal, IconShield } from "@/components/ui/icons";

const ITEMS = [
  { key: "iso14001", icon: IconSeal, image: "/images/bucc-iso-14001-2015.jpeg" },
  { key: "iso9001", icon: IconFile },
  { key: "iso45001", icon: IconShield },
] as const;

export function CredentialsCards({
  items,
  closeLabel,
}: {
  items: { key: (typeof ITEMS)[number]["key"]; title: string; body: string }[];
  closeLabel: string;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const openItem = ITEMS.find((item) => item.key === openKey);

  useEffect(() => {
    if (!openKey) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenKey(null);
    }
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [openKey]);

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {ITEMS.map((meta) => {
          const item = items.find((entry) => entry.key === meta.key);
          if (!item) return null;
          const Icon = meta.icon;
          const className =
            "flex items-start gap-3 rounded-xl border border-[#FFC72C] bg-[#F7F4EE] px-5 py-4 text-start text-ink transition hover:-translate-y-0.5";
          const content = (
            <>
              <Icon className="mt-0.5 size-5 shrink-0 text-[#FFC72C]" />
              <span className="min-w-0">
                <span className="block text-sm font-semibold tracking-tight">{item.title}</span>
                <span className="mt-1 block truncate text-xs text-ink/55">{item.body}</span>
              </span>
            </>
          );
          if ("image" in meta && meta.image) {
            return (
              <button key={item.key} type="button" className={`w-full ${className}`} onClick={() => setOpenKey(item.key)}>
                {content}
              </button>
            );
          }
          return (
            <Link key={item.key} href="/documents" className={className}>
              {content}
            </Link>
          );
        })}
      </div>
      {openItem && "image" in openItem ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4"
          onClick={() => setOpenKey(null)}
          role="dialog"
          aria-modal="true"
          aria-label={items.find((item) => item.key === openItem.key)?.title || closeLabel}
        >
          <button
            type="button"
            className="absolute end-4 top-4 rounded-full bg-white/10 px-3 py-1.5 text-sm text-white hover:bg-white/20"
            onClick={() => setOpenKey(null)}
          >
            {closeLabel}
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={openItem.image}
            alt={items.find((item) => item.key === openItem.key)?.title || ""}
            className="max-h-[88vh] max-w-full object-contain"
            onClick={(event) => event.stopPropagation()}
          />
        </div>
      ) : null}
    </>
  );
}
