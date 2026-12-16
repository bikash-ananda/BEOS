import type { Metadata } from "next";
import Storefront from "@/components/storefront/storefront";
type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const ne = lang === "ne";
  return {
    title: ne ? "उत्पादन तथा इलेक्ट्रोनिक कम्पोनेन्टहरू" : "Products & Components",
    description: ne ? "मित्रा इलेक्ट्रोनिक्सका कम्पोनेन्ट र उपकरणहरू हेर्नुहोस्।" : "Explore electronic components and engineering products from MITRA Electronics.",
    alternates: { canonical: `/${lang}/store`, languages: { en: "/en/store", ne: "/ne/store", "x-default": "/en/store" } },
  };
}
export default async function ShopHome({ params }: Props) {
  const { lang } = await params;
  return <Storefront lang={lang} />;
}
