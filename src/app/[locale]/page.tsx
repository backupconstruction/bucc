import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HomePage } from "@/components/home/home-page";
import { SiteJsonLd } from "@/components/seo/json-ld";
import {
  getArticles,
  getCategories,
  getDocuments,
  getProjects,
  getSettings,
  getTestimonials,
} from "@/lib/cms";
import { localized, openGraphBase } from "@/lib/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const settings = await getSettings();
  const t = await getTranslations({ locale, namespace: "meta" });
  const isArabic = locale === "ar";
  const title = isArabic ? t("homeTitle") : settings.companyName.en;
  const description = isArabic
    ? t("homeDescription")
    : localized(settings.about, locale) || localized(settings.tagline, locale);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/${locale}` },
    openGraph: {
      ...openGraphBase(locale),
      type: "website",
      title,
      description,
      url: `/${locale}`,
      images: ["/images/villa-compound.jpg"],
    },
  };
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [settings, projects, articles, documents, testimonials, categories] =
    await Promise.all([
      getSettings(),
      getProjects(),
      getArticles(),
      getDocuments(),
      getTestimonials(),
      getCategories(),
    ]);

  return (
    <>
    <SiteJsonLd settings={settings} locale={locale} />
    <HomePage
      locale={locale}
      settings={settings}
      projects={projects}
      ongoing={projects.filter((item) => item.status === "in_progress")}
      articles={articles}
      documents={documents}
      testimonials={testimonials}
      categories={categories}
    />
    </>
  );
}
