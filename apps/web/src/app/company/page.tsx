"use client";

import Link from "next/link";

export default function CompanyGateway() {
  return (
    <main className="min-h-screen bg-[#102b45] px-5 py-16 text-white">
      <div className="mx-auto flex min-h-[70vh] max-w-lg items-center justify-center">
        <section className="w-full rounded-3xl border border-white/10 bg-white/[0.06] p-8 text-center shadow-2xl backdrop-blur">
          <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#e55a2f] text-2xl font-black">
            M
          </div>

          <div className="mt-6 text-xs font-bold uppercase tracking-[0.2em] text-orange-300">
            Mitra
          </div>

          <h1 className="mt-3 text-3xl font-black">Company Management</h1>

          <p className="mt-4 leading-7 text-slate-300">
            This area is reserved for authorized Mitra personnel. Sign in to
            continue to your company workspace.
          </p>

          <Link
            href="/login"
            className="mt-8 block min-h-12 rounded-xl bg-[#e55a2f] px-6 py-3 font-bold text-white transition hover:bg-[#f2764f]"
          >
            Continue to Mitra
          </Link>

          <Link
            href="/"
            className="mt-4 block min-h-11 rounded-xl border border-white/15 px-6 py-3 text-sm font-semibold text-slate-300 transition hover:bg-white/10"
          >
            Return to Mitra
          </Link>
        </section>
      </div>
    </main>
  );
}
