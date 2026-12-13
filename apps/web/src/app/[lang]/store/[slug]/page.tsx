import type { Metadata } from "next";
import StoreProductDetail from "@/components/storefront/store-product-detail";

type PageProps = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  return lang === "ne"
    ? {
        title: "उत्पादन विवरण",
        description: "बिकाश इन्जिनियरिङका उत्पादन विशिष्टता, वारेन्टी र सोधपुछ जानकारी।",
      }
    : {
        title: "Product details",
        description: "Product specifications, warranty and enquiry information from Bikash Engineering.",
      };
}

export default async function StoreProductPage({ params }: PageProps) {
  const { lang, slug } = await params;
  return <StoreProductDetail lang={lang} slug={slug} />;
}
