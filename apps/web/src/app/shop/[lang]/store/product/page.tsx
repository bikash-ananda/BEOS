import type { Metadata } from "next";
import { Suspense } from "react";
import StoreProductRoute from "@/components/storefront/store-product-route";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  const nepali = lang === "ne";

  return {
    title: nepali ? "उत्पादन विवरण र मूल्य" : "Product specifications and pricing",
    description: nepali
      ? "MITRA इलेक्ट्रोनिक्सका उत्पादनको वास्तविक विवरण, प्राविधिक विशेषता, मूल्य र उपलब्धता हेर्नुहोस्।"
      : "Explore verified MITRA Electronics product details, technical specifications, pricing and stock availability.",
    robots: {
      index: lang === "en" || lang === "ne",
      follow: true,
    },
    openGraph: {
      type: "website",
      siteName: "MITRA Electronics",
      title: nepali ? "उत्पादन विवरण र मूल्य | MITRA" : "Product specifications and pricing | MITRA",
      description: nepali
        ? "उत्पादनको प्राविधिक विवरण, मूल्य र स्टक उपलब्धता।"
        : "Product specifications, pricing and stock availability.",
    },
  };
}

export default async function ShopProduct({ params }: Props) {
  const { lang } = await params;
  return (
    <Suspense
      fallback={
        <section className="store-state">
          {lang === "ne" ? "उत्पादन विवरण लोड हुँदैछ…" : "Loading product details…"}
        </section>
      }
    >
      <StoreProductRoute lang={lang} />
    </Suspense>
  );
}
