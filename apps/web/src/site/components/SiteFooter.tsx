import Link from "next/link";
import { COMPANY } from "../config";
import SiteLogo from "./SiteLogo";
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
          <p className="s-footer-brand"><SiteLogo className="s-footer-logo" /><span>{c.meta.siteName}</span></p>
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
            {COMPANY.emails.map((email) => (
              <li key={email}><a href={`mailto:${email}`} dir="ltr">{email}</a></li>
            ))}
            <li><a href={`tel:${COMPANY.phone}`} dir="ltr">{COMPANY.phone}</a></li>
            <li><a href={`https://wa.me/${COMPANY.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a></li>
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
        </span>
      </div>
    </footer>
  );
}

