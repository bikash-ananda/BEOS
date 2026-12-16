import StoreQuoteRequest from "@/components/storefront/store-quote-request";
type Props = { params: Promise<{ lang: string }> };
export default async function ShopQuote({ params }: Props) {
  const { lang } = await params;
  return <StoreQuoteRequest lang={lang} />;
}
