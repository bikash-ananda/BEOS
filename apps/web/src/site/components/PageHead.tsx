import Link from "next/link";
import type { ReactNode } from "react";

export default function PageHead({
  homeHref,
  homeLabel,
  crumbs = [],
  title,
  lead,
}: {
  homeHref: string;
  homeLabel: string;
  crumbs?: { href?: string; label: string }[];
  title: string;
  lead?: ReactNode;
}) {
  return (
    <div className="s-pagehead">
      <div className="s-container">
        <nav className="s-crumbs" aria-label="Breadcrumb">
          <Link href={homeHref}>{homeLabel}</Link>
          {crumbs.map((crumb) => (
            <span key={crumb.label}>
              {" / "}
              {crumb.href ? <Link href={crumb.href}>{crumb.label}</Link> : crumb.label}
            </span>
          ))}
        </nav>
        <h1>{title}</h1>
        {lead && <p className="s-lead">{lead}</p>}
      </div>
    </div>
  );
}