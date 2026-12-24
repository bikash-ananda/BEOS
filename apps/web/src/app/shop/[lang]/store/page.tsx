import type { Metadata } from "next";
import Storefront from "@/components/storefront/storefront";

type Props = { params: Promise<{ lang: string }> };

const SHOP_ORIGIN = "https://shop.mitrasolution.com.np";

const STORE_METADATA = {
  en: {
    title: "Electronic Components & Engineering Products | MITRA Shop",
    description:
      "Shop electronic components, sensors, development boards, robotics parts and engineering equipment in Nepal. Explore specifications, prices and stock availability.",
  },
  ne: {
    title: "इलेक्ट्रोनिक कम्पोनेन्ट तथा इन्जिनियरिङ सामग्री | MITRA स्टोर",
    description:
      "नेपालमा इलेक्ट्रोनिक कम्पोनेन्ट, सेन्सर, डेभलपमेन्ट बोर्ड, रोबोटिक्स पार्ट्स र इन्जिनियरिङ उपकरणका विवरण, मूल्य तथा स्टक उपलब्धता हेर्नुहोस्।",
  },
} as const;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;

  if (lang !== "en" && lang !== "ne") {
    return { robots: { index: false, follow: true } };
  }

  const content = STORE_METADATA[lang];
  const canonical = new URL(`/${lang}/store`, SHOP_ORIGIN).toString();
  const languages = {
    en: new URL("/en/store", SHOP_ORIGIN).toString(),
    ne: new URL("/ne/store", SHOP_ORIGIN).toString(),
    "x-default": new URL("/en/store", SHOP_ORIGIN).toString(),
  };

  return {
    title: content.title,
    description: content.description,
    alternates: { canonical, languages },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      siteName: "MITRA Electronics",
      title: content.title,
      description: content.description,
      url: canonical,
    },
    twitter: {
      card: "summary",
      title: content.title,
      description: content.description,
    },
  };
}

export default async function ShopHome({ params }: Props) {
  const { lang } = await params;
  return <Storefront lang={lang} />;
}
