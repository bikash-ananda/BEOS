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
  title: "MITRA | Engineering, Electronics & Technology in Nepal",
  description:
    "MITRA is a Nepal-based engineering and technology company delivering electronics, electrical systems, IoT, automation, robotics, software and R&D solutions.",
  keywords: [
    "MITRA Nepal",
    "MITRA Electronics",
    "electronics components Nepal",
    "electronics supplier Nepal",
    "engineering company Nepal",
    "engineering Pokhara",
    "electrical engineering",
    "electronic engineering",
    "IoT solutions Nepal",
    "industrial automation Nepal",
    "robotics Nepal",
    "research and development Nepal",
    "software development Nepal",
  ],
  applicationName: "MITRA",
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    locale: "en_NP",
    siteName: "MITRA",
    title: "MITRA | Engineering, Electronics & Technology in Nepal",
    description:
      "Engineering, electronics, IoT, automation and R&D solutions from MITRA in Nepal.",
    images: ["/opengraph-image"],
  },
  twitter: {
    card: "summary_large_image",
    title: "MITRA | Engineering, Electronics & Technology in Nepal",
    description:
      "Engineering, electronics, IoT, automation and R&D solutions from MITRA in Nepal.",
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

