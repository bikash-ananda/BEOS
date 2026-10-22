"use client";

import Image from "next/image";
import type { WebsiteTeamMember } from "@/lib/public-content";

export type TeamMember = WebsiteTeamMember;

type TeamCardProps = {
  member: TeamMember;
};

export default function TeamCard({ member }: TeamCardProps) {
  return (
    <article className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-500 hover:-translate-y-2 hover:shadow-2xl">
      {/* Photo */}
      <div className="relative aspect-[4/5] overflow-hidden bg-slate-100">
        {member.image ? (
          <Image
            src={member.image}
            alt={member.name}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 33vw, 25vw"
            className="object-cover object-center transition duration-700 group-hover:scale-105"
            style={{ objectPosition: member.imagePosition ?? "50% 50%" }}
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#102b45] via-[#173f67] to-[#e55a2f]">
            <div className="text-center">
              <div className="mx-auto grid h-24 w-24 place-items-center rounded-full border border-white/20 bg-white/10 text-4xl font-black text-white backdrop-blur">
                {member.name.charAt(0).toUpperCase()}
              </div>

              <div className="mt-5 text-xs font-bold uppercase tracking-[0.25em] text-white/60">
                MITRA
              </div>
            </div>
          </div>
        )}

        {/* Gradient */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#102b45] via-transparent to-transparent opacity-80" />

        {/* Professional ID */}
        <div className="absolute left-4 top-4 rounded-full border border-white/20 bg-[#102b45]/80 px-3 py-1.5 text-[10px] font-bold tracking-[0.15em] text-white backdrop-blur">
          {member.id}
        </div>

        {/* Department */}
        <div className="absolute bottom-4 left-4 right-4">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-300">
            {member.department}
          </p>

          <h3 className="mt-1 text-2xl font-black text-white">
            {member.name}
          </h3>
        </div>
      </div>

      {/* Details */}
      <div className="p-6">
        <p className="text-sm font-bold text-[#e55a2f]">
          {member.position}
        </p>

        <p className="mt-2 text-sm font-semibold text-[#13283d]">
          {member.specialization}
        </p>

        <p className="mt-3 text-sm leading-6 text-slate-600">
          {member.description}
        </p>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-5">
          <span className="text-xs font-semibold text-slate-400">
            MITRA Team
          </span>

          <span
            aria-hidden="true"
            className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-[#102b45] transition group-hover:bg-[#e55a2f] group-hover:text-white"
          >
            →
          </span>
        </div>
      </div>
    </article>
  );
}
