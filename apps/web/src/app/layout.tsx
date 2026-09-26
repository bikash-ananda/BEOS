import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { PUBLIC_SITE_URL } from "@/lib/site";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: PUBLIC_SITE_URL,
  alternates: {
    canonical: "/",
  },
  title: "Mitra | Engineering · Technology · Innovation",
  description:
    "Mitra is the engineering and technology brand of Bikash Engineering Pvt. Ltd. Explore engineering services, connected systems, software, automation and project enquiries.",
  keywords: [
    "Mitra",
    "Bikash Engineering",
    "engineering Nepal",
    "engineering Pokhara",
    "electronics",
    "AI",
    "IoT",
    "automation",
    "robotics",
    "smart farming",
    "AgriTech",
    "software",
  ],
  applicationName: "Mitra",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "en_NP",
    siteName: "Mitra",
    title: "Mitra | Engineering · Technology · Innovation",
    description:
      "Engineering, technology and innovation by Bikash Engineering Pvt. Ltd. in Pokhara, Nepal.",
    url: PUBLIC_SITE_URL,
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mitra | Engineering · Technology · Innovation",
    description:
      "Engineering, technology and innovation by Bikash Engineering Pvt. Ltd.",
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}