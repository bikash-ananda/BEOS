"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export default function SiteLogo({ className }: { className: string }) {
  const [logo, setLogo] = useState<string | null>(null);
  useEffect(() => {
    let active = true;
    fetch("/api/v1/website/content", { cache: "no-store" })
      .then((response) => response.ok ? response.json() : null)
      .then((content: { landing?: { logoImage?: string } } | null) => {
        if (active) setLogo(content?.landing?.logoImage ?? null);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);
  return (
    <span className={className}>
      {logo
        ? <Image src={logo} alt="Mitra company logo" width={40} height={40} unoptimized />
        : <span role="img" aria-label="Mitra logo mark">M</span>}
    </span>
  );
}
