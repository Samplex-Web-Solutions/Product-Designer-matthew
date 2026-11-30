import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import ContactWidget from "../components/ContactWidget";
import { ArrowUpRightIcon, ArrowLeftIcon } from "@heroicons/react/24/solid";

const PROFILE = {
  initials: "AM",
  firstLine: "Akinkunmi",
  fullName: "Akinkunmi Matthew",
  roleTitle: "UI/UX Designer",
  email: "akinkunmi.mat@gmail.com",
  avatarUrl:
    "https://nihvlpualzqyghiquimb.supabase.co/storage/v1/object/public/project-images/Profile/profile.png",
  cvUrl:
    "https://nihvlpualzqyghiquimb.supabase.co/storage/v1/object/public/project-files/AKINKUNMI_MATTHEW_OLANREWAJU.pdf",
};

function resolveSlotImage(images = [], slot, fallbackIndex = 0) {
  if (!Array.isArray(images) || images.length === 0) return null;
  const matched = images.find((img) => img?.slot === slot);
  if (matched) return matched;
  return images[fallbackIndex] || null;
}

export default function CaseStudyPage({ projectId, onBack }) {
  const [project, setProject] = useState(null);
  const [nextProject, setNextProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [widgetSignal, setWidgetSignal] = useState(0);
  const [downloadingCv, setDownloadingCv] = useState(false);

  useEffect(() => {
    async function fetchCaseStudy() {
      setLoading(true);

      const { data: allProjects } = await supabase
        .from("projects")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (allProjects && allProjects.length > 0) {
        const index = allProjects.findIndex(
          (p) => String(p.id) === String(projectId) || p.slug === projectId
        );

        const current = index !== -1 ? allProjects[index] : allProjects[0];
        const next = allProjects[(index + 1) % allProjects.length];

        setProject(current);
        setNextProject(next);
      }

      setLoading(false);
    }

    fetchCaseStudy();
    window.scrollTo(0, 0);
  }, [projectId]);

  const handleDownloadCv = async () => {
    if (!PROFILE.cvUrl) {
      setWidgetSignal((n) => n + 1);
      return;
    }

    setDownloadingCv(true);
    try {
      const response = await fetch(PROFILE.cvUrl);
      if (!response.ok) throw new Error("Failed to download CV");

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = "AKINKUNMI_MATTHEW_OLANREWAJU.pdf";
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(blobUrl);
    } catch {
      window.open(PROFILE.cvUrl, "_blank", "noopener,noreferrer");
    } finally {
      setDownloadingCv(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#120c16] text-zinc-400 flex items-center justify-center text-sm">
        Loading case study...
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-[#120c16] text-white flex flex-col items-center justify-center px-6">
        <p className="text-zinc-400 mb-4">Case study not found.</p>
        <button
          type="button"
          onClick={onBack}
          className="text-[#e85d04] hover:underline text-sm font-semibold"
        >
          ← Back to Work
        </button>
      </div>
    );
  }

  const images = Array.isArray(project.images) ? project.images : [];
  const coverImageObj = resolveSlotImage(images, "cover", 0);
  const decisionImageObj = resolveSlotImage(images, "decision", 1);
  const finalMainObj = resolveSlotImage(images, "final_1", 2);
  const finalScreen2Obj = resolveSlotImage(images, "final_2", 3);
  const finalScreen3Obj = resolveSlotImage(images, "final_3", 4);

  const initialLetter = project.title?.[0]?.toUpperCase() || "S";
  const decisionsList = Array.isArray(project.decisions)
    ? project.decisions
    : [];

  return (
    <div className="min-h-screen bg-[#120c16] text-white selection:bg-[#e85d04] selection:text-white">
      {/* Floating Pill Navbar */}
      <header className="sticky top-5 z-40 px-4">
        <nav className="max-w-4xl mx-auto rounded-full bg-[#1b1220]/95 backdrop-blur-md border border-white/10 px-3 py-2 flex items-center justify-between shadow-xl">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2.5"
          >
            {PROFILE.avatarUrl ? (
              <img
                src={PROFILE.avatarUrl}
                alt={PROFILE.fullName}
                className="h-9 w-9 rounded-full object-cover object-top border border-white/15"
              />
            ) : (
              <div className="h-9 w-9 rounded-full bg-[#e85d04]/20 border border-[#e85d04]/50 flex items-center justify-center text-xs font-bold text-[#ff7b29]">
                {PROFILE.initials}
              </div>
            )}
          </button>

          <div className="hidden sm:flex items-center gap-7 text-xs font-medium text-zinc-300">
            <button onClick={onBack} className="hover:text-[#e85d04] transition">
              Home
            </button>
            <button
              onClick={onBack}
              className="text-white font-semibold hover:text-[#e85d04] transition"
            >
              Work{" "}
              <span className="inline-block w-1 h-1 rounded-full bg-[#e85d04] ml-0.5" />
            </button>
            <button onClick={onBack} className="hover:text-[#e85d04] transition">
              About
            </button>
            <button
              type="button"
              onClick={() => setWidgetSignal((n) => n + 1)}
              className="hover:text-[#e85d04] transition"
            >
              Contact
            </button>
          </div>

          <button
            type="button"
            onClick={handleDownloadCv}
            disabled={downloadingCv}
            className="rounded-full bg-[#e85d04] hover:bg-[#f46a0e] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-white transition"
          >
            {downloadingCv ? "Downloading..." : "Download CV"}
          </button>
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="max-w-6xl mx-auto px-6 pt-10 pb-20 space-y-24">
        {/* Back Button */}
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white transition"
          >
            <ArrowLeftIcon className="w-3.5 h-3.5" />
            Back to Work
          </button>
        </div>

        {/* Header Section */}
        <section className="space-y-6">
          <div className="flex items-center gap-2 text-[11px] tracking-[0.22em] uppercase text-[#e85d04]">
            <span className="w-4 h-[1.5px] bg-[#e85d04]" />
            <span>
              CASE STUDY {String(project.sort_order || 1).padStart(2, "0")}
            </span>
          </div>

          <div className="grid md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-7">
              <h1 className="text-6xl sm:text-7xl font-bold tracking-tight">
                {project.title}
              </h1>
            </div>
            <div className="md:col-span-5 text-sm sm:text-base text-zinc-400 leading-relaxed pt-2">
              {project.case_study_subtitle ||
                project.summary ||
                project.description}
            </div>
          </div>

          {/* Hero Cover Image Box */}
          <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-[#1a1120] border border-white/10 flex items-center justify-center">
            {coverImageObj?.url ? (
              <img
                src={coverImageObj.url}
                alt={coverImageObj.name || project.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-64 h-64 rounded-full border border-white/5 flex items-center justify-center">
                <div className="w-44 h-44 rounded-full border border-white/10 flex items-center justify-center">
                  <div className="w-24 h-24 rounded-full border border-[#e85d04]/40 flex items-center justify-center text-3xl font-bold text-white">
                    {initialLetter}
                  </div>
                </div>
              </div>
            )}
            <div className="absolute bottom-4 left-4 flex items-center gap-2.5 text-[11px] text-zinc-300 bg-[#120c16]/85 backdrop-blur-md px-3.5 py-2 rounded-lg border border-white/10">
              <span className="h-6 w-6 rounded-full border border-[#e85d04]/50 text-[#e85d04] font-mono text-[10px] font-bold flex items-center justify-center">
                01
              </span>
              <div className="leading-tight">
                <p className="text-[10px] font-semibold tracking-wider uppercase text-zinc-200">
                  CASE STUDY COVER
                </p>
                <p className="text-[10px] text-zinc-500">
                  {coverImageObj?.name || "Actual product screens to be added"}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Project Overview Metadata Section */}
        <section className="space-y-8 pt-4">
          <div className="grid md:grid-cols-12 gap-8">
            <div className="md:col-span-3 text-[11px] tracking-[0.2em] uppercase text-[#e85d04] font-semibold">
              PROJECT OVERVIEW
            </div>
            <div className="md:col-span-9 space-y-6">
              <h2 className="text-3xl sm:text-5xl font-bold leading-tight">
                {project.overview_heading ||
                  "Designing for a clearer, more useful experience."}
              </h2>
              <p className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl">
                {project.overview_text ||
                  "This case study is structured to hold the verified story, process and final product screens. Detailed project information will be added when supplied."}
              </p>
            </div>
          </div>

          <div className="pt-8 border-t border-b border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-6 py-6 text-xs">
            <div>
              <p className="text-[10px] tracking-wider uppercase text-zinc-500 mb-1">
                PROJECT
              </p>
              <p className="font-semibold text-zinc-200">{project.title}</p>
            </div>
            <div>
              <p className="text-[10px] tracking-wider uppercase text-zinc-500 mb-1">
                DISCIPLINE
              </p>
              <p className="font-semibold text-zinc-200">
                {project.discipline || "Product Design"}
              </p>
            </div>
            <div>
              <p className="text-[10px] tracking-wider uppercase text-zinc-500 mb-1">
                PROJECT TYPE
              </p>
              <p className="font-semibold text-zinc-200">
                {project.project_type || "Web Application"}
              </p>
            </div>
            <div>
              <p className="text-[10px] tracking-wider uppercase text-zinc-500 mb-1">
                FORMAT
              </p>
              <p className="font-semibold text-zinc-200">
                {project.format || "Web application"}
              </p>
            </div>
          </div>
        </section>

        {/* 01 — THE PROBLEM */}
        <section className="pt-8 border-t border-white/5 grid md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-3 text-5xl font-bold text-zinc-700">
            01
          </div>
          <div className="md:col-span-9 space-y-5">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#e85d04] font-semibold">
              THE PROBLEM
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold">
              {project.problem_heading || "The context behind the product"}
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              {project.problem_summary ||
                project.summary ||
                project.description}
            </p>
            {project.problem_quote && (
              <div className="pl-4 border-l-2 border-[#e85d04] text-xs sm:text-sm text-zinc-300 italic py-1">
                {project.problem_quote}
              </div>
            )}
          </div>
        </section>

        {/* 02 — PROJECT GOALS */}
        <section className="pt-8 border-t border-white/5 grid md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-3 text-5xl font-bold text-zinc-700">
            02
          </div>
          <div className="md:col-span-9 space-y-5">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#e85d04] font-semibold">
              PROJECT GOALS
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold">
              What the experience needed to achieve
            </h2>
            <div className="divide-y divide-white/10">
              {(project.goals?.length > 0
                ? project.goals
                : [
                    "Confirmed project objective to be added.",
                    "Confirmed user-experience goal to be added.",
                    "Confirmed product requirement to be added.",
                  ]
              ).map((goal, idx) => (
                <div
                  key={idx}
                  className="py-4 flex items-center gap-4 text-xs sm:text-sm text-zinc-300"
                >
                  <span className="text-[11px] font-mono text-[#e85d04]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span>{goal}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 03 — DESIGN APPROACH */}
        <section className="pt-8 border-t border-white/5 grid md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-3 text-5xl font-bold text-zinc-700">
            03
          </div>
          <div className="md:col-span-9 space-y-6">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#e85d04] font-semibold">
              DESIGN APPROACH
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold">
              {project.approach_heading || "From understanding to interface"}
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              {project.approach_text ||
                "Research, flows, information architecture, wireframes, prototypes and iteration notes will be documented here when the methods used on this project are confirmed."}
            </p>
            <div className="aspect-[16/8] w-full rounded-2xl bg-[#18101c] border border-dashed border-white/15 flex items-center justify-center text-xs text-zinc-500 overflow-hidden">
              {project.process_image ? (
                <img
                  src={project.process_image}
                  alt="Process documentation"
                  className="w-full h-full object-cover"
                />
              ) : (
                "Process documentation placeholder"
              )}
            </div>
          </div>
        </section>

        {/* 04 — KEY DESIGN DECISIONS */}
        <section className="pt-8 border-t border-white/5 space-y-8">
          <div className="grid md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-3 text-5xl font-bold text-zinc-700">
              04
            </div>
            <div className="md:col-span-9 space-y-3">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#e85d04] font-semibold">
                KEY DESIGN DECISIONS
              </p>
              <div className="grid md:grid-cols-12 gap-6 items-baseline">
                <h2 className="md:col-span-7 text-3xl sm:text-4xl font-bold">
                  {project.decisions_heading || "Decisions with purpose"}
                </h2>
                <p className="md:col-span-5 text-xs text-zinc-400">
                  {project.decisions_summary ||
                    "Interface rationale and annotated details will accompany the actual product screens."}
                </p>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-12 gap-6 items-stretch">
            <div className="md:col-span-8 aspect-[16/10] rounded-2xl bg-[#1a1120] border border-white/10 flex items-center justify-center relative overflow-hidden">
              {decisionImageObj?.url ? (
                <img
                  src={decisionImageObj.url}
                  alt={decisionImageObj.name || "Decision preview"}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-44 h-44 rounded-full border border-white/10 flex items-center justify-center">
                  <div className="w-20 h-20 rounded-full border border-[#e85d04]/40 flex items-center justify-center text-2xl font-bold text-white">
                    {initialLetter}
                  </div>
                </div>
              )}
            </div>
            <div className="md:col-span-4 space-y-4 flex flex-col justify-between">
              {(decisionsList.length > 0
                ? decisionsList.slice(0, 2)
                : [
                    {
                      title: "Design decision",
                      rationale: "Verified rationale to be added.",
                    },
                    {
                      title: "Design decision",
                      rationale: "Verified rationale to be added.",
                    },
                  ]
              ).map((item, idx) => {
                const title =
                  typeof item === "string"
                    ? item
                    : item?.title || "Design decision";
                const rationale =
                  typeof item === "object" && item?.rationale
                    ? item.rationale
                    : "Verified rationale to be added.";
                return (
                  <div
                    key={idx}
                    className="rounded-xl bg-[#18101c] border border-white/10 p-5 space-y-2 flex-1"
                  >
                    <span className="text-[11px] font-mono text-[#e85d04]">
                      0{idx + 1}
                    </span>
                    <h4 className="text-sm font-bold">{title}</h4>
                    <p className="text-xs text-zinc-400">{rationale}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 05 — FINAL DESIGN */}
        <section className="pt-8 border-t border-white/5 space-y-8">
          <div className="grid md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-3 text-5xl font-bold text-zinc-700">
              05
            </div>
            <div className="md:col-span-9 space-y-3">
              <p className="text-[11px] tracking-[0.2em] uppercase text-[#e85d04] font-semibold">
                FINAL DESIGN
              </p>
              <div className="grid md:grid-cols-12 gap-6 items-baseline">
                <h2 className="md:col-span-7 text-3xl sm:text-4xl font-bold">
                  {project.final_heading || "The finished experience"}
                </h2>
                <p className="md:col-span-5 text-xs text-zinc-400 leading-relaxed">
                  {project.final_summary ||
                    "Actual desktop or mobile product screens will be presented here once supplied."}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* Primary Screen Frame */}
            <div className="relative aspect-[16/9] w-full rounded-2xl bg-[#1a1120] border border-white/10 overflow-hidden flex items-center justify-center">
              {finalMainObj?.url ? (
                <img
                  src={finalMainObj.url}
                  alt={finalMainObj.name || `${project.title} final screen 1`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="relative flex items-center justify-center w-full h-full">
                  <div className="w-64 h-64 rounded-full border border-white/5 flex items-center justify-center">
                    <div className="w-44 h-44 rounded-full border border-white/10 flex items-center justify-center">
                      <div className="w-20 h-20 rounded-full border border-[#e85d04]/40 flex items-center justify-center text-2xl font-bold text-white">
                        {initialLetter}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div className="absolute bottom-4 left-4 flex items-center gap-2.5 bg-[#120c16]/85 backdrop-blur-md px-3.5 py-2 rounded-lg border border-white/10">
                <span className="h-6 w-6 rounded-full border border-[#e85d04]/50 text-[#e85d04] font-mono text-[10px] font-bold flex items-center justify-center">
                  01
                </span>
                <div className="leading-tight">
                  <p className="text-[10px] font-semibold tracking-wider uppercase text-zinc-200">
                    {finalMainObj?.url
                      ? "FINAL PRODUCT SCREENS"
                      : "FINAL PRODUCT SCREENS PLACEHOLDER"}
                  </p>
                  <p className="text-[10px] text-zinc-500">
                    {finalMainObj?.name || "Actual product screens to be added"}
                  </p>
                </div>
              </div>
            </div>

            {/* Two Supporting Screens */}
            <div className="grid sm:grid-cols-2 gap-6">
              {[
                { imgObj: finalScreen2Obj, badge: "02" },
                { imgObj: finalScreen3Obj, badge: "03" },
              ].map(({ imgObj, badge }) => (
                <div
                  key={badge}
                  className="relative aspect-[16/10] rounded-2xl bg-[#1a1120] border border-white/10 overflow-hidden flex items-center justify-center"
                >
                  {imgObj?.url ? (
                    <img
                      src={imgObj.url}
                      alt={imgObj.name || `${project.title} screen ${badge}`}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-44 h-44 rounded-full border border-white/10 flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full border border-[#e85d04]/40 flex items-center justify-center text-xl font-bold text-white">
                        {initialLetter}
                      </div>
                    </div>
                  )}

                  <div className="absolute bottom-4 left-4 flex items-center gap-2.5 bg-[#120c16]/85 backdrop-blur-md px-3.5 py-2 rounded-lg border border-white/10">
                    <span className="h-6 w-6 rounded-full border border-[#e85d04]/50 text-[#e85d04] font-mono text-[10px] font-bold flex items-center justify-center">
                      {badge}
                    </span>
                    <div className="leading-tight">
                      <p className="text-[10px] font-semibold tracking-wider uppercase text-zinc-200">
                        {imgObj?.url
                          ? "INTERFACE SCREEN"
                          : "INTERFACE SCREEN PLACEHOLDER"}
                      </p>
                      <p className="text-[10px] text-zinc-500">
                        {imgObj?.name || "Actual product screens to be added"}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 06 — OUTCOME & REFLECTION */}
        <section className="pt-8 border-t border-white/5 grid md:grid-cols-12 gap-8 items-start">
          <div className="md:col-span-3 text-5xl font-bold text-zinc-700">
            06
          </div>
          <div className="md:col-span-9 space-y-4">
            <p className="text-[11px] tracking-[0.2em] uppercase text-[#e85d04] font-semibold">
              OUTCOME & REFLECTION
            </p>
            <div className="grid md:grid-cols-12 gap-6 items-baseline">
              <h2 className="md:col-span-7 text-3xl sm:text-4xl font-bold">
                {project.reflection_heading || "Learning from the work"}
              </h2>
              <p className="md:col-span-5 text-xs text-zinc-400 leading-relaxed">
                {project.reflection_text ||
                  "Verified outcomes, important decisions and personal reflections will be added."}
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Burnt-Orange Next Project CTA Banner */}
      {nextProject && (
        <section
          onClick={() => {
            window.location.hash = `case-study-${
              nextProject.slug || nextProject.id
            }`;
          }}
          className="bg-[#d9530f] text-white py-20 px-6 cursor-pointer hover:bg-[#c84b0b] transition"
        >
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-6">
            <div className="space-y-4">
              <p className="text-[11px] tracking-[0.2em] uppercase text-white/80">
                EXPLORE ANOTHER PROJECT
              </p>
              <h2 className="text-4xl sm:text-6xl font-bold tracking-tight">
                {nextProject.title}
              </h2>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onBack();
                }}
                className="text-xs underline text-white/90 hover:text-white"
              >
                Back to all projects
              </button>
            </div>
            <ArrowUpRightIcon className="w-12 h-12 text-white shrink-0" />
          </div>
        </section>
      )}

      {/* Footer */}
      <footer className="bg-[#120c16] border-t border-white/10 py-8 px-6 text-xs text-zinc-400">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center text-[11px] font-bold text-white">
              {PROFILE.initials}
            </div>
            <div>
              <div className="font-semibold text-[#e85d04]">
                {PROFILE.fullName}
              </div>
              <div className="text-[11px] text-zinc-500">
                {PROFILE.roleTitle}
              </div>
            </div>
          </div>

          <div className="flex gap-6">
            <button onClick={onBack} className="hover:text-white">
              Home
            </button>
            <button onClick={onBack} className="hover:text-white">
              Work
            </button>
            <button onClick={onBack} className="hover:text-white">
              About
            </button>
            <button
              type="button"
              onClick={() => setWidgetSignal((n) => n + 1)}
              className="hover:text-white"
            >
              Contact
            </button>
          </div>

          <div className="text-[11px] text-zinc-500">
            © 2026 {PROFILE.firstLine}. All rights reserved.
          </div>
        </div>
      </footer>

      <ContactWidget
        whatsappNumber="2347070045631"
        externalOpenSignal={widgetSignal}
      />
    </div>
  );
}