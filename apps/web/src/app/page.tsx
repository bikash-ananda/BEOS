import MitraExperience from "@/components/mitra/MitraExperience";
import { PUBLIC_SITE_URL } from "@/lib/site";

const organizationStructuredData = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: "Mitra",
  legalName: "Bikash Engineering Pvt. Ltd.",
  url: PUBLIC_SITE_URL.toString(),
  description:
    "Engineering, technology and innovation services from Pokhara, Nepal.",
  address: {
    "@type": "PostalAddress",
    addressLocality: "Pokhara",
    addressCountry: "NP",
  },
};

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(organizationStructuredData).replace(/</g, "\\u003c"),
        }}
      />
      <MitraExperience />
    </>
  );
}
