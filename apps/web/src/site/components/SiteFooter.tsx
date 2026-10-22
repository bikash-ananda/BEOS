import Link from "next/link";
import { COMPANY } from "../config";
import type { SiteContent } from "../content/types";
import type { SiteLang } from "../languages";

export default function SiteFooter({
  lang,
  c,
}: {
  lang: SiteLang;
  c: SiteContent;
}) {
  const year = new Date().getFullYear();
  return (
    <footer className="s-footer">
      <div className="s-container s-footer-grid">
        <div>
          <p className="s-footer-brand">{c.meta.siteName}</p>
          <p className="s-muted-light">{c.footer.about}</p>
        </div>
        <div>
          <h2>{c.footer.servicesTitle}</h2>
          <ul>
            {c.services.items.map((item) => (
              <li key={item.slug}>
                <Link href={`/${lang}/services/${item.slug}`}>{item.title}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>{c.footer.companyTitle}</h2>
          <ul>
            <li><Link href={`/${lang}/about`}>{c.nav.about}</Link></li>
            <li><Link href={`/${lang}/global-services`}>{c.nav.global}</Link></li>
            <li><Link href={`/${lang}/industries`}>{c.nav.industries}</Link></li>
            <li><Link href={`/${lang}/projects`}>{c.nav.projects}</Link></li>
            <li><Link href={`/${lang}/contact`}>{c.nav.contact}</Link></li>
          </ul>
        </div>
        <div>
          <h2>{c.footer.contactTitle}</h2>
          <ul>
            <li>{c.contact.locationValue}</li>
            <li>{c.contact.timezoneValue}</li>
            {COMPANY.email && (
              <li><a href={`mailto:${COMPANY.email}`}>{COMPANY.email}</a></li>
            )}
            {COMPANY.phone && <li dir="ltr">{COMPANY.phone}</li>}
          </ul>
        </div>
      </div>
      <div className="s-container s-footer-bottom">
        <span>
          © {year} {COMPANY.brandName}. {c.common.allRightsReserved}
        </span>
        <span className="s-footer-links">
          <Link href={`/${lang}/privacy`}>{c.footer.privacy}</Link>
          <Link href={`/${lang}/terms`}>{c.footer.terms}</Link>
          <Link href={`/${lang}/credits`}>{c.footer.credits}</Link>
          <Link href="/login">{c.common.staffSignIn}</Link>
        </span>
      </div>
    </footer>
  );
}