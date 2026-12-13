import { siteUrl } from "@/lib/utils";
import type { SiteSettings } from "@/lib/types";

export function SiteJsonLd({
  settings,
  locale,
}: {
  settings: SiteSettings;
  locale: string;
}) {
  // Google uses one site name per domain, so both languages declare the same
  // preferred name and list the Arabic name as the alternate.
  const url = siteUrl("/");
  const names = {
    name: settings.companyName.en,
    alternateName: [settings.companyName.ar, "BUCC"],
  };
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${url}#website`,
        ...names,
        url,
        publisher: { "@id": `${url}#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${url}#organization`,
        ...names,
        url,
        email: settings.email,
        telephone: settings.phone,
        address: {
          "@type": "PostalAddress",
          streetAddress: locale === "ar" ? settings.address.ar : settings.address.en,
          addressLocality: locale === "ar" ? "الدوحة" : "Doha",
          addressCountry: "QA",
        },
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
