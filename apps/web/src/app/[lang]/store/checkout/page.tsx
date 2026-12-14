import type { Metadata } from "next";
import StoreCheckout from "@/components/storefront/store-checkout";

export const metadata: Metadata = {
  title: "Checkout",
  description: "Place an order for electronics and engineering products from MITRA Electronics.",
};

type PageProps = { params: Promise<{ lang: string }> };

export default async function StoreCheckoutPage({ params }: PageProps) {
  const { lang } = await params;
  return <StoreCheckout lang={lang} />;
}
