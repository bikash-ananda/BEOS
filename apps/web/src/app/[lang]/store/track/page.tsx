import type { Metadata } from "next";
import StoreOrderTracking from "@/components/storefront/store-order-tracking";

export const metadata: Metadata = {
  title: "Track order",
  description: "Track your MITRA Electronics order using your order number and checkout email.",
};

type PageProps = { params: Promise<{ lang: string }> };

export default async function StoreOrderTrackingPage({ params }: PageProps) {
  const { lang } = await params;
  return <StoreOrderTracking lang={lang} />;
}
