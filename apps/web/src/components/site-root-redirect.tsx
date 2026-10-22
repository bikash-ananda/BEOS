"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { isSiteLang } from "@/site/languages";

export default function SiteRootRedirect() {
  const router = useRouter();
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("site-lang");
      if (stored && isSiteLang(stored)) router.replace(`/${stored}`);
    } catch {
      // Keep the language chooser usable when storage is unavailable.
    }
  }, [router]);
  return null;
}
