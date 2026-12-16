import type { Metadata } from "next";
import { Suspense } from "react";
import StoreProductRoute from "@/components/storefront/store-product-route";
type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  return { title: lang === "ne" ? "उत्पादन विवरण" : "Product details", robots: { index: false, follow: true } };
}
export default async function ShopProduct({ params }: Props) {
  const { lang } = await params;
  return <Suspense fallback={<section className="store-state">{lang === "ne" ? "उत्पादन विवरण लोड हुँदैछ…" : "Loading product details…"}</section>}>
    <StoreProductRoute lang={lang} />
  </Suspense>;
}
