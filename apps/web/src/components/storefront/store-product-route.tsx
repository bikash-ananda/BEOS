"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import StoreProductDetail from "./store-product-detail";

export default function StoreProductRoute({ lang }: { lang: string }) {
  const searchParams = useSearchParams();
  const slug = searchParams.get("slug")?.trim() ?? "";

  if (!slug) {
    const nepali = lang === "ne";
    return (
      <main className="store-page">
        <section className="store-state">
          <h1>{nepali ? "उत्पादन छानिएको छैन" : "No product selected"}</h1>
          <p>
            {nepali
              ? "क्याटलगबाट उत्पादन छानेर यसको विवरण हेर्नुहोस्।"
              : "Choose a product from the catalogue to view its details."}
          </p>
          <Link className="store-enquiry-button" href={`/${lang}/store`}>
            {nepali ? "उत्पादन सूचीमा फर्कनुहोस्" : "Back to products"}
          </Link>
        </section>
      </main>
    );
  }

  return <StoreProductDetail lang={lang} slug={slug} />;
}
