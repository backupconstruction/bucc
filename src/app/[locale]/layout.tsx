import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { LocaleAttributes } from "@/components/locale-attributes";
import { SiteToast } from "@/components/ui/site-toast";
import { getSettings } from "@/lib/cms";
import { BRAND, localized, openGraphBase } from "@/lib/utils";

export const dynamic = "force-dynamic";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const brand = localized(BRAND, locale);
  return {
    title: { absolute: brand, template: `%s | ${brand}` },
    openGraph: { ...openGraphBase(locale), type: "website" },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as "en" | "ar")) notFound();
  setRequestLocale(locale);
  const messages = await getMessages();
  const settings = await getSettings();

  return (
    <NextIntlClientProvider messages={messages}>
      <LocaleAttributes locale={locale} />
      <SiteToast />
      <Header
        hours={localized(settings.hours, locale)}
        companyName={localized(settings.companyName, locale)}
      />
      <main>{children}</main>
      <Footer settings={settings} locale={locale} />
    </NextIntlClientProvider>
  );
}
