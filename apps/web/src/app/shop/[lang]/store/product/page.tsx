import { Suspense } from "react";
import StoreProductRoute from "@/components/storefront/store-product-route";
type Props = { params: Promise<{ lang: string }> };
export default async function ShopProduct({ params }: Props) {
  const { lang } = await params;
  return <Suspense fallback={<section className="store-state">{lang === "ne" ? "उत्पादन विवरण लोड हुँदैछ…" : "Loading product details…"}</section>}>
    <StoreProductRoute lang={lang} />
  </Suspense>;
}
