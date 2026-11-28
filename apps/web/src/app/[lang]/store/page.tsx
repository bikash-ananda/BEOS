import type { Metadata } from "next";
import Storefront from "@/components/storefront/storefront";

export const metadata: Metadata = {
  title: "Products & Components",
  description: "Explore electronic components, devices and engineering equipment from Bikash Engineering.",
};

type PageProps = { params: Promise<{ lang: string }> };

export default async function StorePage({ params }: PageProps) {
  const { lang } = await params;
  return <Storefront lang={lang} />;
}
