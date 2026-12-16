import type { Metadata } from "next";
import StoreCheckout from "@/components/storefront/store-checkout";
export const metadata: Metadata = { title: "Checkout", robots: { index: false, follow: false } };
type Props = { params: Promise<{ lang: string }> };
export default async function ShopCheckout({ params }: Props) {
  const { lang } = await params;
  return <StoreCheckout lang={lang} />;
}
