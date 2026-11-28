import type { Metadata } from "next";
import StoreQuoteRequest from "@/components/storefront/store-quote-request";

export const metadata: Metadata = {
  title: "Request a quotation",
  description: "Request a quotation for electronic components, devices and engineering products from Bikash Engineering.",
};

type PageProps = { params: Promise<{ lang: string }> };

export default async function StoreQuotePage({ params }: PageProps) {
  const { lang } = await params;
  return <StoreQuoteRequest lang={lang} />;
}
