import type { Metadata } from "next";
import Storefront from "@/components/storefront/storefront";
type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const ne = lang === "ne";
  return {
    title: ne ? "उत्पादन तथा इलेक्ट्रोनिक कम्पोनेन्टहरू" : "Products & Components",
    description: ne ? "मित्रा इलेक्ट्रोनिक्सका कम्पोनेन्ट, उपकरण र इन्जिनियरिङ सामग्रीको क्याटलग हेर्नुहोस्।" : "Browse MITRA Electronics' catalogue of electronic components, devices and engineering products.",
    alternates: {
      canonical: `/${lang}/store`,
      languages: {
        en: "/en/store",
        ne: "/ne/store",
        "x-default": "/en/store",
      },
    },
    openGraph: {
      type: "website",
      siteName: "MITRA Electronics",
      title: ne ? "उत्पादन तथा इलेक्ट्रोनिक कम्पोनेन्टहरू | MITRA" : "Products & Components | MITRA Electronics",
      description: ne ? "मित्रा इलेक्ट्रोनिक्सका कम्पोनेन्ट, उपकरण र इन्जिनियरिङ सामग्रीको क्याटलग हेर्नुहोस्।" : "Browse MITRA Electronics' catalogue of electronic components, devices and engineering products.",
      url: `/${lang}/store`,
    },
    twitter: {
      card: "summary",
      title: ne ? "उत्पादन तथा इलेक्ट्रोनिक कम्पोनेन्टहरू | MITRA" : "Products & Components | MITRA Electronics",
      description: ne ? "मित्रा इलेक्ट्रोनिक्सका कम्पोनेन्ट, उपकरण र इन्जिनियरिङ सामग्रीको क्याटलग हेर्नुहोस्।" : "Browse MITRA Electronics' catalogue of electronic components, devices and engineering products.",
    },
  };
}
export default async function ShopHome({ params }: Props) {
  const { lang } = await params;
  return <Storefront lang={lang} />;
}
