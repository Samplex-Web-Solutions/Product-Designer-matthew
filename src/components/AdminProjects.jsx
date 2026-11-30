import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import {
  fetchProjects,
  createProject,
  updateProject,
  deleteProject,
} from "../services/projectService";

const IMAGE_SLOTS = [
  { value: "cover", label: "Cover (Hero)" },
  { value: "decision", label: "04 — Decision Showcase" },
  { value: "final_1", label: "05 — Final Main Screen" },
  { value: "final_2", label: "05 — Final Screen 02 (Left)" },
  { value: "final_3", label: "05 — Final Screen 03 (Right)" },
  { value: "gallery", label: "Extra / Gallery" },
];

function getDefaultSlotForIndex(index) {
  const order = ["cover", "decision", "final_1", "final_2", "final_3"];
  return order[index] || "gallery";
}

const EMPTY_FORM = {
  title: "",
  slug: "",
  category: "WEB APPLICATION",
  summary: "",
  description: "",
  case_study_subtitle: "",
  discipline: "Product Design",
  project_type: "Web Application",
  format: "Web application",
  overview_heading: "Designing for a clearer, more useful experience.",
  overview_text: "",
  problem_heading: "The context behind the product",
  problem_summary: "",
  problem_quote: "",
  goalsText: "",
  approach_heading: "From understanding to interface",
  approach_text: "",
  decisions_heading: "Decisions with purpose",
  decisions_summary: "",
  decisionsText: "",
  final_heading: "The finished experience",
  final_summary: "",
  reflection_heading: "Learning from the work",
  reflection_text: "",
  techText: "",
  live_url: "",
  code_url: "",
  sort_order: 0,
  featured: false,
  is_private: false,
  existingImages: [],
  existingAttachments: [],
};

function slugify(text = "") {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseLines(text = "") {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

function parseDecisions(text = "") {
  return parseLines(text).map((line, idx) => {
    const [titlePart, rationalePart] = line.split("|");
    return {
      title: (titlePart || `Design decision ${idx + 1}`).trim(),
      rationale: (rationalePart || "").trim(),
    };
  });
}

function formatDecisionsForForm(decisions = []) {
  if (!Array.isArray(decisions)) return "";
  return decisions
    .map((item) => {
      if (typeof item === "string") return item;
      if (item?.rationale)
        return `${item.title || "Design decision"} | ${item.rationale}`;
      return item?.title || "";
    })
    .filter(Boolean)
    .join("\n");
}

export default function AdminProjects({ session }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [pendingImages, setPendingImages] = useState([]); // [{ file, slot }]
  const [attachmentFiles, setAttachmentFiles] = useState([]);
  const [statusMsg, setStatusMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  async function loadProjects() {
    setLoading(true);
    setErrorMsg("");
    try {
      const data = await fetchProjects();
      setProjects(data || []);
    } catch (err) {
      setErrorMsg(err.message || "Failed to load projects");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProjects();
  }, []);

  const resetForm = () => {
    setEditingProject(null);
    setForm(EMPTY_FORM);
    setPendingImages([]);
    setAttachmentFiles([]);
  };

  const handleEditClick = (project) => {
    setStatusMsg("");
    setErrorMsg("");
    setEditingProject(project);
    setForm({
      title: project.title || "",
      slug: project.slug || slugify(project.title || ""),
      category: project.category || "WEB APPLICATION",
      summary: project.summary || project.description || "",
      description: project.description || project.summary || "",
      case_study_subtitle: project.case_study_subtitle || "",
      discipline: project.discipline || "Product Design",
      project_type: project.project_type || "Web Application",
      format: project.format || "Web application",
      overview_heading:
        project.overview_heading ||
        "Designing for a clearer, more useful experience.",
      overview_text: project.overview_text || "",
      problem_heading:
        project.problem_heading || "The context behind the product",
      problem_summary: project.problem_summary || "",
      problem_quote: project.problem_quote || "",
      goalsText: Array.isArray(project.goals) ? project.goals.join("\n") : "",
      approach_heading:
        project.approach_heading || "From understanding to interface",
      approach_text: project.approach_text || "",
      decisions_heading:
        project.decisions_heading || "Decisions with purpose",
      decisions_summary: project.decisions_summary || "",
      decisionsText: formatDecisionsForForm(project.decisions),
      final_heading: project.final_heading || "The finished experience",
      final_summary: project.final_summary || "",
      reflection_heading:
        project.reflection_heading || "Learning from the work",
      reflection_text: project.reflection_text || "",
      techText: Array.isArray(project.tech) ? project.tech.join(", ") : "",
      live_url: project.live_url || "",
      code_url: project.code_url || "",
      sort_order: project.sort_order ?? 0,
      featured: Boolean(project.featured),
      is_private: Boolean(project.is_private),
      existingImages: Array.isArray(project.images)
        ? project.images.map((img, idx) => ({
            ...img,
            slot: img.slot || getDefaultSlotForIndex(idx),
          }))
        : [],
      existingAttachments: Array.isArray(project.attachments)
        ? project.attachments
        : [],
    });
    setPendingImages([]);
    setAttachmentFiles([]);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDeleteClick = async (project) => {
    const confirmed = window.confirm(
      `Delete "${project.title}"? This will also remove its project record and uploaded files.`
    );
    if (!confirmed) return;

    setDeletingId(project.id);
    setStatusMsg("");
    setErrorMsg("");

    try {
      await deleteProject(project);
      setProjects((prev) => prev.filter((item) => item.id !== project.id));
      if (editingProject?.id === project.id) {
        resetForm();
      }
      setStatusMsg(`Deleted "${project.title}".`);
    } catch (err) {
      setErrorMsg(err.message || "Failed to delete project");
    } finally {
      setDeletingId(null);
    }
  };

  const handleImageFilesChange = (e) => {
    const files = Array.from(e.target.files || []);
    const currentTotal = form.existingImages.length + pendingImages.length;

    const mapped = files.map((file, idx) => ({
      file,
      slot: getDefaultSlotForIndex(currentTotal + idx),
    }));

    setPendingImages((prev) => [...prev, ...mapped]);
    e.target.value = "";
  };

  const updatePendingImageSlot = (index, nextSlot) => {
    setPendingImages((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, slot: nextSlot } : item))
    );
  };

  const removePendingImage = (index) => {
    setPendingImages((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateExistingImageSlot = (key, nextSlot) => {
    setForm((prev) => ({
      ...prev,
      existingImages: prev.existingImages.map((img, idx) => {
        const imgKey = img.path || img.url || img.name || idx;
        return imgKey === key ? { ...img, slot: nextSlot } : img;
      }),
    }));
  };

  const removeExistingImage = (pathOrName) => {
    setForm((prev) => ({
      ...prev,
      existingImages: prev.existingImages.filter(
        (img, idx) => (img.path || img.url || img.name || idx) !== pathOrName
      ),
    }));
  };

  const removeExistingAttachment = (pathOrName) => {
    setForm((prev) => ({
      ...prev,
      existingAttachments: prev.existingAttachments.filter(
        (file, idx) =>
          (file.path || file.url || file.name || idx) !== pathOrName
      ),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg("");
    setErrorMsg("");

    const cleanSummary = (form.summary || form.description || "").trim();
    const cleanDescription = (form.description || form.summary || "").trim();

    const payload = {
      title: form.title.trim(),
      slug: (form.slug || slugify(form.title)).trim(),
      category: form.category.trim() || "WEB APPLICATION",
      summary: cleanSummary,
      description: cleanDescription,
      case_study_subtitle: form.case_study_subtitle.trim() || cleanSummary,
      discipline: form.discipline.trim() || "Product Design",
      project_type: form.project_type.trim() || "Web Application",
      format: form.format.trim() || "Web application",
      overview_heading:
        form.overview_heading.trim() ||
        "Designing for a clearer, more useful experience.",
      overview_text: form.overview_text.trim(),
      problem_heading:
        form.problem_heading.trim() || "The context behind the product",
      problem_summary: form.problem_summary.trim(),
      problem_quote: form.problem_quote.trim(),
      goals: parseLines(form.goalsText),
      approach_heading:
        form.approach_heading.trim() || "From understanding to interface",
      approach_text: form.approach_text.trim(),
      decisions_heading:
        form.decisions_heading.trim() || "Decisions with purpose",
      decisions_summary: form.decisions_summary.trim(),
      decisions: parseDecisions(form.decisionsText),
      final_heading: form.final_heading.trim() || "The finished experience",
      final_summary: form.final_summary.trim(),
      reflection_heading:
        form.reflection_heading.trim() || "Learning from the work",
      reflection_text: form.reflection_text.trim(),
      tech: form.techText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      live_url: form.live_url.trim() || null,
      code_url: form.code_url.trim() || null,
      sort_order: Number(form.sort_order) || 0,
      featured: Boolean(form.featured),
      is_private: Boolean(form.is_private),
      images: form.existingImages,
      newImageItems: pendingImages,
      attachments: form.existingAttachments,
      newAttachments: attachmentFiles,
    };

    try {
      if (editingProject) {
        const updated = await updateProject(editingProject.id, payload);
        setProjects((prev) =>
          prev.map((p) => (p.id === editingProject.id ? updated : p))
        );
        setStatusMsg(`Updated "${updated.title}".`);
      } else {
        const created = await createProject(payload);
        setProjects((prev) => [created, ...prev]);
        setStatusMsg(`Published "${created.title}".`);
      }
      resetForm();
    } catch (err) {
      setErrorMsg(err.message || "Failed to save project");
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div className="min-h-screen bg-[#120c16] text-white px-4 py-8">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-[#e85d04]">
              Admin Dashboard
            </p>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1">
              {editingProject
                ? `Edit: ${editingProject.title}`
                : "Manage Projects & Case Studies"}
            </h1>
            {session?.user?.email && (
              <p className="text-xs text-zinc-400 mt-1">
                Signed in as {session.user.email}
              </p>
            )}
          </div>

          <div className="flex items-center gap-3">
            <a
              href="/"
              className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-white/5 transition"
            >
              View Live Site
            </a>
            <button
              type="button"
              onClick={handleSignOut}
              className="rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-semibold text-white transition"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Alerts */}
        {statusMsg && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs text-emerald-300">
            {statusMsg}
          </div>
        )}
        {errorMsg && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs text-red-300">
            {errorMsg}
          </div>
        )}

        {/* Create / Edit Form */}
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-[#18101c] border border-white/10 p-6 space-y-8"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">
              {editingProject ? "Update Project" : "Publish New Project"}
            </h2>
            {editingProject && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-zinc-400 hover:text-white underline"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {/* Core Details */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-zinc-400">Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => {
                  const nextTitle = e.target.value;
                  setForm((prev) => ({
                    ...prev,
                    title: nextTitle,
                    slug: editingProject ? prev.slug : slugify(nextTitle),
                  }));
                }}
                placeholder="Sentinel"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-zinc-400">Slug</label>
              <input
                type="text"
                value={form.slug}
                onChange={(e) =>
                  setForm({ ...form, slug: slugify(e.target.value) })
                }
                placeholder="sentinel"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-zinc-400">Category</label>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="WEB APPLICATION"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-zinc-400">Discipline</label>
              <input
                type="text"
                value={form.discipline}
                onChange={(e) =>
                  setForm({ ...form, discipline: e.target.value })
                }
                placeholder="Product Design"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-zinc-400">Project Type</label>
              <input
                type="text"
                value={form.project_type}
                onChange={(e) =>
                  setForm({ ...form, project_type: e.target.value })
                }
                placeholder="Web Application"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-zinc-400">Format</label>
              <input
                type="text"
                value={form.format}
                onChange={(e) => setForm({ ...form, format: e.target.value })}
                placeholder="Web application"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Summary & Description */}
          <div className="grid md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs text-zinc-400">
                Summary / Card Intro *
              </label>
              <textarea
                rows={3}
                required
                value={form.summary}
                onChange={(e) =>
                  setForm({
                    ...form,
                    summary: e.target.value,
                    description: e.target.value,
                  })
                }
                placeholder="Short overview shown on cards and case study header..."
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs text-zinc-400">
                Case Study Header Subtitle
              </label>
              <textarea
                rows={3}
                value={form.case_study_subtitle}
                onChange={(e) =>
                  setForm({ ...form, case_study_subtitle: e.target.value })
                }
                placeholder="Optional right-column intro beside the case study title..."
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {/* Overview & Problem */}
          <div className="grid md:grid-cols-2 gap-4 pt-4 border-t border-white/10">
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#e85d04]">
                Project Overview
              </h3>
              <input
                type="text"
                value={form.overview_heading}
                onChange={(e) =>
                  setForm({ ...form, overview_heading: e.target.value })
                }
                placeholder="Overview heading"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
              <textarea
                rows={3}
                value={form.overview_text}
                onChange={(e) =>
                  setForm({ ...form, overview_text: e.target.value })
                }
                placeholder="Overview details..."
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#e85d04]">
                01 — The Problem
              </h3>
              <input
                type="text"
                value={form.problem_heading}
                onChange={(e) =>
                  setForm({ ...form, problem_heading: e.target.value })
                }
                placeholder="Problem heading"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={form.problem_summary}
                onChange={(e) =>
                  setForm({ ...form, problem_summary: e.target.value })
                }
                placeholder="Context behind the problem..."
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={form.problem_quote}
                onChange={(e) =>
                  setForm({ ...form, problem_quote: e.target.value })
                }
                placeholder="Highlighted problem quote / callout"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Goals, Approach, Decisions, Final & Reflection */}
          <div className="grid md:grid-cols-2 gap-4 pt-4 border-t border-white/10">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#e85d04] block">
                02 — Project Goals (one per line)
              </label>
              <textarea
                rows={4}
                value={form.goalsText}
                onChange={(e) => setForm({ ...form, goalsText: e.target.value })}
                placeholder={
                  "Simplify discovery and monitoring\nReduce cognitive load in workflows"
                }
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#e85d04] block">
                03 — Design Approach
              </label>
              <input
                type="text"
                value={form.approach_heading}
                onChange={(e) =>
                  setForm({ ...form, approach_heading: e.target.value })
                }
                placeholder="Approach heading"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
              <textarea
                rows={3}
                value={form.approach_text}
                onChange={(e) =>
                  setForm({ ...form, approach_text: e.target.value })
                }
                placeholder="Research, IA, wireframes, prototyping..."
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#e85d04] block">
                04 — Key Design Decisions (Title | Rationale per line)
              </label>
              <input
                type="text"
                value={form.decisions_heading}
                onChange={(e) =>
                  setForm({ ...form, decisions_heading: e.target.value })
                }
                placeholder="Decisions heading"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={form.decisions_summary}
                onChange={(e) =>
                  setForm({ ...form, decisions_summary: e.target.value })
                }
                placeholder="Decisions intro summary"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
              <textarea
                rows={3}
                value={form.decisionsText}
                onChange={(e) =>
                  setForm({ ...form, decisionsText: e.target.value })
                }
                placeholder={"Unified feed filter | Faster triage across sources"}
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-wider text-[#e85d04] block">
                05 & 06 — Final Design & Reflection
              </label>
              <input
                type="text"
                value={form.final_heading}
                onChange={(e) =>
                  setForm({ ...form, final_heading: e.target.value })
                }
                placeholder="Final design heading"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
              <input
                type="text"
                value={form.final_summary}
                onChange={(e) =>
                  setForm({ ...form, final_summary: e.target.value })
                }
                placeholder="Final design summary"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
              <textarea
                rows={2}
                value={form.reflection_text}
                onChange={(e) =>
                  setForm({ ...form, reflection_text: e.target.value })
                }
                placeholder="Outcome & reflection notes..."
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Tech, Links & Order */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-white/10">
            <div className="space-y-1">
              <label className="text-xs text-zinc-400">
                Tech (comma-separated)
              </label>
              <input
                type="text"
                value={form.techText}
                onChange={(e) => setForm({ ...form, techText: e.target.value })}
                placeholder="Figma, React, Tailwind"
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-zinc-400">Live URL</label>
              <input
                type="url"
                value={form.live_url}
                onChange={(e) => setForm({ ...form, live_url: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-zinc-400">Code / Case Link</label>
              <input
                type="url"
                value={form.code_url}
                onChange={(e) => setForm({ ...form, code_url: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-zinc-400">Sort Order</label>
              <input
                type="number"
                value={form.sort_order}
                onChange={(e) =>
                  setForm({ ...form, sort_order: e.target.value })
                }
                className="w-full rounded-xl bg-white/5 border border-white/15 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          {/* Slotted Images & Attachments */}
          <div className="grid md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
            <div className="space-y-3">
              <label className="text-xs text-zinc-400 block">
                Project Images & Case Study Slots
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageFilesChange}
                className="block w-full text-xs text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-[#e85d04] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />

              {form.existingImages.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Uploaded Images
                  </p>
                  {form.existingImages.map((img, i) => {
                    const key = img.path || img.url || img.name || i;
                    return (
                      <div
                        key={key}
                        className="flex items-center justify-between gap-2 rounded-xl bg-white/5 border border-white/10 px-3 py-2 text-xs"
                      >
                        <span className="truncate flex-1">
                          {img.name || `Image ${i + 1}`}
                        </span>
                        <select
                          value={img.slot || getDefaultSlotForIndex(i)}
                          onChange={(e) =>
                            updateExistingImageSlot(key, e.target.value)
                          }
                          className="rounded-lg bg-[#120c16] border border-white/15 px-2 py-1 text-xs text-zinc-200"
                        >
                          {IMAGE_SLOTS.map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => removeExistingImage(key)}
                          className="text-red-400 hover:text-red-300 px-1.5 font-bold"
                          title="Remove image"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {pendingImages.length > 0 && (
                <div className="space-y-2 pt-2">
                  <p className="text-[11px] uppercase tracking-wider text-[#e85d04]">
                    Ready to Upload
                  </p>
                  {pendingImages.map((item, idx) => (
                    <div
                      key={`${item.file.name}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-xl bg-[#e85d04]/10 border border-[#e85d04]/30 px-3 py-2 text-xs"
                    >
                      <span className="truncate flex-1">{item.file.name}</span>
                      <select
                        value={item.slot}
                        onChange={(e) =>
                          updatePendingImageSlot(idx, e.target.value)
                        }
                        className="rounded-lg bg-[#120c16] border border-white/15 px-2 py-1 text-xs text-zinc-200"
                      >
                        {IMAGE_SLOTS.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => removePendingImage(idx)}
                        className="text-red-400 hover:text-red-300 px-1.5 font-bold"
                        title="Remove file"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-xs text-zinc-400 block">
                Add Project Files / PDFs
              </label>
              <input
                type="file"
                multiple
                onChange={(e) =>
                  setAttachmentFiles(Array.from(e.target.files || []))
                }
                className="block w-full text-xs text-zinc-300 file:mr-3 file:rounded-lg file:border-0 file:bg-white/10 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
              />
              {form.existingAttachments.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {form.existingAttachments.map((file, i) => {
                    const key = file.path || file.url || file.name || i;
                    return (
                      <div
                        key={key}
                        className="flex items-center gap-2 rounded-lg bg-white/5 border border-white/10 px-2.5 py-1 text-xs"
                      >
                        <span className="truncate max-w-[150px]">
                          {file.name}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeExistingAttachment(key)}
                          className="text-red-400 hover:text-red-300"
                        >
                          ×
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Flags & Submit */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
            <div className="flex items-center gap-6 text-xs">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) =>
                    setForm({ ...form, featured: e.target.checked })
                  }
                />
                <span>Featured</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_private}
                  onChange={(e) =>
                    setForm({ ...form, is_private: e.target.checked })
                  }
                />
                <span>Private (hide external links)</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-[#e85d04] hover:bg-[#f46a0e] disabled:opacity-60 px-6 py-2.5 text-sm font-semibold text-white transition"
            >
              {saving
                ? "Saving..."
                : editingProject
                ? "Save Changes"
                : "Publish Project"}
            </button>
          </div>
        </form>

        {/* Published Projects List */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">
              Published Projects ({projects.length})
            </h2>
            <button
              type="button"
              onClick={loadProjects}
              className="text-xs text-zinc-400 hover:text-white underline"
            >
              Refresh List
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-zinc-400">Loading published projects...</p>
          ) : projects.length === 0 ? (
            <p className="text-sm text-zinc-400">No projects published yet.</p>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {projects.map((project) => (
                <article
                  key={project.id}
                  className="rounded-2xl bg-[#18101c] border border-white/10 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {project.images?.[0]?.url && (
                      <div className="h-44 bg-black/40 overflow-hidden">
                        <img
                          src={project.images[0].url}
                          alt={project.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}

                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#e85d04] font-semibold uppercase tracking-wider">
                          {project.category || "PROJECT"}
                        </span>
                        <span className="text-zinc-500">
                          Order: {project.sort_order ?? 0}
                        </span>
                      </div>

                      <h3 className="font-bold text-base">{project.title}</h3>
                      <p className="text-xs text-zinc-400 line-clamp-2">
                        {project.summary || project.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2 border-t border-white/5">
                    <a
                      href={`#case-study-${project.slug || project.id}`}
                      className="text-xs text-zinc-300 hover:text-[#e85d04]"
                    >
                      Preview Case Study →
                    </a>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleEditClick(project)}
                        className="rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs font-medium text-white transition"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        disabled={deletingId === project.id}
                        onClick={() => handleDeleteClick(project)}
                        className="rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 px-3 py-1.5 text-xs font-medium text-red-300 disabled:opacity-50 transition"
                      >
                        {deletingId === project.id ? "Deleting..." : "Delete"}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}