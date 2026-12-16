"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import type { SiteLang } from "../languages";
import LanguageSwitcher from "./LanguageSwitcher";
import SiteLogo from "./SiteLogo";

export interface SiteHeaderProps {
  lang: SiteLang;
  nav: { href: string; label: string }[];
  cta: { href: string; label: string };
  labels: { menu: string; closeMenu: string; language: string };
}

export default function SiteHeader({
  lang,
  nav,
  cta,
  labels,
}: SiteHeaderProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const home = `/${lang}`;

  const isActive = (href: string) =>
    href === home
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="s-header">
      <div className="s-container s-header-inner">
        <Link
          href={home}
          className="s-logo"
          aria-label="Mitra sign in"
          onClick={() => setOpen(false)}
        >
          <SiteLogo className="s-logo-mark" />
          <span>Mitra</span>
        </Link>

        <button
          type="button"
          className="s-menu-btn"
          aria-expanded={open}
          aria-controls="s-nav"
          onClick={() => setOpen((value) => !value)}
        >
          {open ? labels.closeMenu : labels.menu}
        </button>

        <nav
          id="s-nav"
          className={`s-nav${open ? " is-open" : ""}`}
          aria-label="Main"
        >
          <ul>
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href === `${home}/store` ? `https://shop.mitrasolution.com.np${home}/store` : item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="s-nav-actions">
            <a className="s-btn s-btn-light" href="https://admin.mitrasolution.com.np/login">Staff portal</a>
            <LanguageSwitcher lang={lang} label={labels.language} />
            <Link
              href={cta.href}
              className="s-btn s-btn-primary"
              onClick={() => setOpen(false)}
            >
              {cta.label}
            </Link>
          </div>
        </nav>
      </div>
    </header>
  );
}