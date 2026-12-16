import type { Metadata } from "next";
import StoreOrderTracking from "@/components/storefront/store-order-tracking";
export const metadata: Metadata = { title: "Track order", robots: { index: false, follow: false } };
type Props = { params: Promise<{ lang: string }> };
export default async function ShopTrackOrder({ params }: Props) {
  const { lang } = await params;
  return <StoreOrderTracking lang={lang} />;
}
