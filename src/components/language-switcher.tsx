"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <div className="flex items-center gap-1 text-xs font-semibold uppercase tracking-[0.16em]">
      <Link
        href={pathname}
        locale="en"
        hrefLang="en"
        replace
        aria-current={locale === "en" ? "true" : undefined}
        className={cn("px-1.5 py-1", locale === "en" ? "text-gold" : "text-white/60 hover:text-white")}
      >
        EN
      </Link>
      <span className="text-white/30">|</span>
      <Link
        href={pathname}
        locale="ar"
        hrefLang="ar"
        replace
        aria-current={locale === "ar" ? "true" : undefined}
        className={cn("px-1.5 py-1", locale === "ar" ? "text-gold" : "text-white/60 hover:text-white")}
      >
        العربية
      </Link>
    </div>
  );
}
