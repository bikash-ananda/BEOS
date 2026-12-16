import StoreCheckout from "@/components/storefront/store-checkout";
type Props = { params: Promise<{ lang: string }> };
export default async function ShopCheckout({ params }: Props) {
  const { lang } = await params;
  return <StoreCheckout lang={lang} />;
}
