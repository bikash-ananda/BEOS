import Link from "next/link";

export default function CtaBand({
  title,
  text,
  href,
  label,
}: {
  title: string;
  text: string;
  href: string;
  label: string;
}) {
  return (
    <section className="s-cta">
      <div className="s-container">
        <div>
          <h2>{title}</h2>
          <p>{text}</p>
        </div>
        <Link className="s-btn" href={href}>
          {label}
        </Link>
      </div>
    </section>
  );
}