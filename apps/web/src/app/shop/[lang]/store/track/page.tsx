import StoreOrderTracking from "@/components/storefront/store-order-tracking";
type Props = { params: Promise<{ lang: string }> };
export default async function ShopTrackOrder({ params }: Props) {
  const { lang } = await params;
  return <StoreOrderTracking lang={lang} />;
}
