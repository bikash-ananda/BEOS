import type { Metadata } from "next";
import Storefront from "@/components/storefront/storefront";

type PageProps = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { lang } = await params;
  return lang === "ne"
    ? {
        title: "उत्पादन तथा इलेक्ट्रोनिक कम्पोनेन्टहरू",
        description: "बिकाश इन्जिनियरिङका इलेक्ट्रोनिक कम्पोनेन्ट, उपकरण र इन्जिनियरिङ सामग्री हेर्नुहोस्।",
      }
    : {
        title: "Products & Components",
        description: "Explore electronic components, devices and engineering equipment from Bikash Engineering.",
      };
}

export default async function StorePage({ params }: PageProps) {
  const { lang } = await params;
  return <Storefront lang={lang} />;
}
