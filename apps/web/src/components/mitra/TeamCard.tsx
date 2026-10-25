"use client";

import Image from "next/image";
import type { WebsiteTeamMember } from "@/lib/public-content";

export type TeamMember = WebsiteTeamMember;

export default function TeamCard({ member }: { member: TeamMember }) {
  return (
    <article className="group overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        {member.image ? (
          <Image
            src={member.image}
            alt={`Portrait of ${member.name}`}
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, (max-width: 1280px) 33vw, 25vw"
            className="object-cover transition duration-500 group-hover:scale-[1.03]"
            style={{ objectPosition: member.imagePosition ?? "50% 50%" }}
          />
        ) : (
          <div className="grid h-full place-items-center bg-gradient-to-br from-[#102b45] to-[#e55a2f]">
            <span className="grid h-24 w-24 place-items-center rounded-full border border-white/30 bg-white/10 text-4xl font-black text-white">
              {member.name.charAt(0).toUpperCase()}
            </span>
          </div>
        )}
      </div>
      <div className="bg-white p-5 text-[#13283d] sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#9c3f25]">{member.department}</p>
        <h3 className="mt-1 text-xl font-black leading-tight text-[#102b45]">{member.name}</h3>
        <p className="mt-2 text-sm font-bold text-[#9c3f25]">{member.position}</p>
        <p className="mt-2 text-sm font-semibold leading-5 text-[#13283d]">{member.specialization}</p>
        <p className="mt-3 text-sm leading-6 text-slate-600">{member.description}</p>
        <div className="mt-5 border-t border-slate-200 pt-4 text-xs font-semibold text-slate-500">MITRA Team</div>
      </div>
    </article>
  );
}
