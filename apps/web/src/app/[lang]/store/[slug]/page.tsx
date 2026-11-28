import type { Metadata } from "next";
import StoreProductDetail from "@/components/storefront/store-product-detail";

export const metadata: Metadata = {
  title: "Product details",
  description: "Product specifications, warranty and enquiry information from Bikash Engineering.",
};

type PageProps = { params: Promise<{ lang: string; slug: string }> };

export default async function StoreProductPage({ params }: PageProps) {
  const { lang, slug } = await params;
  return <StoreProductDetail lang={lang} slug={slug} />;
}
