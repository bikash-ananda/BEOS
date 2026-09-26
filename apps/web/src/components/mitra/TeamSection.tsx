"use client";

import TeamCard, { TeamMember } from "./TeamCard";

/*
 * MITRA TEAM
 *
 * Team photographs go inside:
 * public/mitra/team/
 *
 * Example:
 * image: "/mitra/team/bikash-ananda.jpg"
 */

const teamMembers: TeamMember[] = [
  {
    id: "MITRA-ME-001",
    name: "Er. Laxmi Bhattarai",
    position: "Mechanical Engineer",
    department: "Mechanical Engineering",
    specialization:
      "Mechanical Engineering · Machine Design · Fabrication · Automation",
    description:
      "Mechanical engineering and machine-development support for practical engineering, fabrication and automation projects.",
    image: "/mitra/team/laxmi-bhattarai.jpg",
  },

  {
    id: "MITRA-SW-001",
    name: "Er. Dhurba Subedi",
    position: "Head of Software",
    department: "Software & IT",
    specialization:
      "Software Engineering · Digital Systems · Business Platforms · IT",
    description:
      "Leads software development and digital-system initiatives across MITRA platforms and technology projects.",
    image: "/mitra/team/dhurba-subedi.jpg",
  },

  {
    id: "MITRA-MG-001",
    name: "Er. Kamal Baral",
    position: "Manager",
    department: "Management & Operations",
    specialization:
      "Project Management · Operations · Engineering Coordination",
    description:
      "Coordinates company operations, projects, teams and engineering activities to support effective project delivery.",
    image: "/mitra/team/kamal-baral.jpg",
  },

  {
    id: "MITRA-ELX-001",
    name: "Er. Amosh Poudel",
    position: "Electronic Engineer",
    department: "Electronics Engineering",
    specialization:
      "Electronics · Embedded Systems · PCB · Sensors · Electronic Systems",
    description:
      "Works on electronic systems, embedded technologies, sensors and practical electronics engineering projects.",
    image: "/mitra/team/amosh-poudel.jpg",
  },

  {
    id: "MITRA-CE-001",
    name: "Er. Sandip Subedi",
    position: "Computer Engineer",
    department: "Computer Engineering",
    specialization:
      "Computer Engineering · Software · Networks · Digital Systems",
    description:
      "Supports computer engineering, software, digital infrastructure and technology-system development.",
    image: "/mitra/team/sandip-subedi.jpg",
  },

  {
    id: "MITRA-CIV-001",
    name: "Er. Research Thapa",
    position: "Civil & Structural Engineer",
    department: "Civil & Structural Engineering",
    specialization:
      "Civil Engineering · Structural Engineering · Infrastructure",
    description:
      "Works across civil and structural engineering requirements supporting infrastructure and multidisciplinary projects.",
    image: "/mitra/team/research-thapa.jpg",
  },

  {
    id: "MITRA-ELE-001",
    name: "Er. Ganesh Neupane",
    position: "Electrical Engineer",
    department: "Electrical Engineering",
    specialization:
      "Electrical Engineering · Power Systems · Control · Electrical Projects",
    description:
      "Supports electrical engineering, power, control and practical electrical-system projects.",
    image: "/mitra/team/ganesh-neupane.jpg",
  },

  {
    id: "MITRA-IOT-001",
    name: "Er. Bikash Ananda",
    position: "IoT & Robotics Engineer",
    department: "IoT · Robotics & Automation",
    specialization:
      "IoT · Robotics · AI · Automation · Embedded Systems",
    description:
      "Leads development across IoT, robotics, AI-assisted systems, automation and connected engineering solutions.",
    image: "/mitra/team/bikash-ananda.jpg",
  },
];

/*
 * Project-based specialist support
 *
 * These specialists support specific MITRA projects
 * according to technical requirements.
 */
const projectSpecialists: TeamMember[] = [
  {
    id: "MITRA-SUP-001",
    name: "Mr. Dharma Raj Bhattarai",
    position: "Project-Based Specialist · Chemist",
    department: "Specialist Support",
    specialization:
      "Chemistry · Chemical Analysis · Project-Based Technical Support",
    description:
      "Provides specialist chemistry knowledge and technical support for projects requiring chemical and material-related expertise.",
    image: "/mitra/team/dharma-raj-bhattarai.jpg",
  },

  {
    id: "MITRA-SUP-002",
    name: "Dr. Sudip Poudel",
    position: "Project-Based Specialist · Veterinary Doctor",
    department: "Specialist Support",
    specialization:
      "Veterinary Science · Animal Health · Wildlife & Agriculture Support",
    description:
      "Provides veterinary expertise for agriculture, livestock and wildlife-related technology and management projects.",
    image: "/mitra/team/sudip-poudel.jpg",
  },
];

export default function TeamSection() {
  return (
    <section
      id="team"
      className="bg-white px-5 py-24 sm:px-8 lg:px-12"
    >
      <div className="mx-auto max-w-7xl">
        {/* Heading */}
        <div className="max-w-3xl">
          <p className="text-xs font-black uppercase tracking-[0.25em] text-[#e55a2f]">
            Our Team
          </p>

          <h2 className="mt-4 text-3xl font-black tracking-tight text-[#13283d] sm:text-4xl lg:text-5xl">
            Engineers, specialists and problem solvers.
          </h2>

          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600">
            MITRA brings together multidisciplinary engineers and technical
            specialists across mechanical, software, management, electronics,
            computer, civil, electrical, IoT and robotics engineering.
          </p>
        </div>

        {/* Core team */}
        <div className="mt-12">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
                Core Team
              </p>
              <h3 className="mt-2 text-2xl font-black text-[#13283d]">
                MITRA Engineering Team
              </h3>
            </div>

            <div className="hidden rounded-full bg-slate-100 px-4 py-2 text-xs font-bold text-slate-500 sm:block">
              {teamMembers.length} Members
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {teamMembers.map((member) => (
              <TeamCard key={member.id} member={member} />
            ))}
          </div>
        </div>

        {/* Project specialists */}
        <div className="mt-20">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#e55a2f]">
              Specialist Support
            </p>

            <h3 className="mt-2 text-2xl font-black text-[#13283d] sm:text-3xl">
              Project-based expertise.
            </h3>

            <p className="mt-3 text-sm leading-6 text-slate-600">
              MITRA also works with specialist professionals who contribute
              their expertise to specific projects and technical requirements.
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:max-w-4xl">
            {projectSpecialists.map((member) => (
              <TeamCard key={member.id} member={member} />
            ))}
          </div>
        </div>

        {/* Team philosophy */}
        <div className="mt-20 rounded-3xl border border-slate-200 bg-[#f7f8fa] p-8 sm:p-10">
          <div className="grid gap-8 lg:grid-cols-3">
            <div>
              <div className="text-3xl font-black text-[#e55a2f]">
                Engineering
              </div>

              <p className="mt-3 text-sm leading-6 text-slate-600">
                Multidisciplinary engineering knowledge forms the foundation
                of our practical solutions.
              </p>
            </div>

            <div>
              <div className="text-3xl font-black text-[#102b45]">
                Technology
              </div>

              <p className="mt-3 text-sm leading-6 text-slate-600">
                Software, electronics, AI, IoT and robotics extend what our
                engineering teams can build.
              </p>
            </div>

            <div>
              <div className="text-3xl font-black text-[#e55a2f]">
                Collaboration
              </div>

              <p className="mt-3 text-sm leading-6 text-slate-600">
                Specialist knowledge joins our engineering teams when a
                project requires expertise from another field.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}