import type { Metadata } from "next";
import StoreQuoteRequest from "@/components/storefront/store-quote-request";
export const metadata: Metadata = { title: "Request a quotation", robots: { index: false, follow: false } };
type Props = { params: Promise<{ lang: string }> };
export default async function ShopQuote({ params }: Props) {
  const { lang } = await params;
  return <StoreQuoteRequest lang={lang} />;
}
