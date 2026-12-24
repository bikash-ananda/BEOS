import type { Metadata } from "next";
import { Suspense } from "react";
import StoreProductRoute from "@/components/storefront/store-product-route";

type PageProps = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  return lang === "ne"
    ? {
        title: "उत्पादन विवरण",
        description: "मित्रा इलेक्ट्रोनिक्सका उत्पादन विशिष्टता, वारेन्टी र सोधपुछ जानकारी।",
      }
    : {
        title: "Product details",
        description: "Product specifications, warranty and enquiry information from MITRA Electronics.",
      };
}

export default async function StoreProductPage({ params }: PageProps) {
  const { lang } = await params;
  return (
    <Suspense
      fallback={
        <main className="store-page">
          <section className="store-state">
            {lang === "ne" ? "उत्पादन विवरण लोड हुँदैछ…" : "Loading product details…"}
          </section>
        </main>
      }
    >
      <StoreProductRoute lang={lang} />
    </Suspense>
  );
}
