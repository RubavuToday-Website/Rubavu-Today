import React, { useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  BookOpen,
  Cpu,
  Globe2,
  GraduationCap,
  HeartPulse,
  Landmark,
  LayoutGrid,
  Lightbulb,
  MapPin,
} from "lucide-react";
import { AMAKURU_DEPARTMENTS } from "../../utils/amakuruDepartments";
import { useLanguage } from "../../context/LanguageContext";

const DEPARTMENT_LABELS = {
  rw: {
    Byose: "Byose",
    Ubuzima: "Ubuzima",
    Iyobokamana: "Iyobokamana",
    Poritike: "Poritike",
    Ikoranabuhanga: "Ikoranabuhanga",
    "Mu Karere": "Mu Karere",
    "Mu Mahanga": "Mu Mahanga",
    Ubuvumbuzi: "Ubuvumbuzi",
    Uburezi: "Uburezi",
  },
  en: {
    Byose: "All",
    Ubuzima: "Health",
    Iyobokamana: "Religion",
    Poritike: "Politics",
    Ikoranabuhanga: "Technology",
    "Mu Karere": "Local",
    "Mu Mahanga": "World",
    Ubuvumbuzi: "Innovation",
    Uburezi: "Education",
  },
  fr: {
    Byose: "Tout",
    Ubuzima: "Santé",
    Iyobokamana: "Religion",
    Poritike: "Politique",
    Ikoranabuhanga: "Technologie",
    "Mu Karere": "Régional",
    "Mu Mahanga": "International",
    Ubuvumbuzi: "Innovation",
    Uburezi: "Éducation",
  },
  sw: {
    Byose: "Zote",
    Ubuzima: "Afya",
    Iyobokamana: "Dini",
    Poritike: "Siasa",
    Ikoranabuhanga: "Teknolojia",
    "Mu Karere": "Kikanda",
    "Mu Mahanga": "Kimataifa",
    Ubuvumbuzi: "Ubunifu",
    Uburezi: "Elimu",
  },
};

const DEPARTMENT_ICONS = {
  Byose: LayoutGrid,
  Ubuzima: HeartPulse,
  Iyobokamana: BookOpen,
  Poritike: Landmark,
  Ikoranabuhanga: Cpu,
  "Mu Karere": MapPin,
  "Mu Mahanga": Globe2,
  Ubuvumbuzi: Lightbulb,
  Uburezi: GraduationCap,
};

export default function AmakuruDepartmentNav() {
  const { pathname } = useLocation();
  const { language } = useLanguage();
  const activeSlug = pathname.replace(/^\/amakuru\/?/, "").split("/")[0];

  const links = useMemo(
    () => [
      { name: "Byose", slug: "", to: "/amakuru" },
      ...AMAKURU_DEPARTMENTS.map((department) => ({
        ...department,
        to: `/amakuru/${department.slug}`,
      })),
    ],
    []
  );

  const labels = DEPARTMENT_LABELS[language] || DEPARTMENT_LABELS.rw;

  return (
    <nav
      aria-label="Amakuru departments"
      className="rt-dept-nav relative mb-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm sm:mb-6 sm:shadow-md"
    >
      <style>{`
        @keyframes rt-dept-in {
          from { opacity: 0; transform: translateY(7px) scale(0.97); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        @keyframes rt-dept-shine {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
        .rt-dept-pill { animation: rt-dept-in 380ms cubic-bezier(0.2, 0.75, 0.3, 1) both; }
        .rt-dept-accent {
          background: linear-gradient(90deg, #B3261E 0%, #ef4444 35%, #f43f5e 65%, #B3261E 100%);
          background-size: 200% 100%;
          animation: rt-dept-shine 8s linear infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .rt-dept-pill, .rt-dept-accent { animation: none; }
        }
      `}</style>

      <div className="rt-dept-accent h-1 w-full" aria-hidden="true" />

      <div className="flex flex-wrap items-center gap-x-2 gap-y-2 px-3 py-3 sm:gap-x-2.5 sm:px-5 sm:py-4">
        <div className="mr-0.5 flex shrink-0 items-center gap-2 border-r border-slate-200 pr-2.5 sm:pr-4">
          <span className="relative flex h-2 w-2" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-red-600" />
          </span>
          <span className="font-post-title text-[10px] font-black uppercase tracking-[0.14em] text-red-600 sm:text-xs sm:tracking-[0.18em]">
            Amakuru:
          </span>
        </div>

        {links.map((link, index) => {
          const isActive = link.slug === activeSlug;
          const Icon = DEPARTMENT_ICONS[link.name] || LayoutGrid;

          return (
            <Link
              key={link.slug || "all"}
              to={link.to}
              aria-current={isActive ? "page" : undefined}
              style={{ animationDelay: `${index * 35}ms` }}
              className={`rt-dept-pill group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 font-body text-[9px] font-bold uppercase leading-none tracking-[0.04em] transition-all duration-200 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 sm:px-3 sm:py-2 sm:text-[10px] lg:text-[10.5px] ${
                isActive
                  ? "border-red-600 bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-md shadow-red-500/25"
                  : "border-slate-200 bg-slate-50/70 text-slate-600 hover:-translate-y-0.5 hover:border-red-200 hover:bg-red-50 hover:text-red-700 hover:shadow-sm"
              }`}
            >
              <Icon
                className={`h-3 w-3 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                  isActive ? "text-white" : "text-red-500/80 group-hover:text-red-600"
                }`}
                aria-hidden="true"
                strokeWidth={2.2}
              />
              <span>{labels[link.name] || link.name}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
