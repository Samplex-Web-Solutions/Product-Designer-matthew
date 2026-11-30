import { supabase } from "../lib/supabaseClient";

const IMAGE_BUCKET = "project-images";
const FILE_BUCKET = "project-files";

const DEFAULT_SLOT_ORDER = [
  "cover",
  "decision",
  "final_1",
  "final_2",
  "final_3",
];

function getDefaultSlotForIndex(index) {
  return DEFAULT_SLOT_ORDER[index] || "gallery";
}

function sanitizeFileName(name) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_");
}

function getItemKey(item) {
  return item?.path || item?.url || item?.name;
}

export async function uploadFiles(files, bucket, folder = "general") {
  const uploaded = [];

  for (const file of Array.from(files || [])) {
    const filePath = `${folder}/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}-${sanitizeFileName(file.name)}`;

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(filePath, file, { upsert: false });

    if (uploadError) throw uploadError;

    const { data: urlData } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    uploaded.push({
      name: file.name,
      url: urlData.publicUrl,
      path: filePath,
    });
  }

  return uploaded;
}

export async function removeStorageItems(items, bucket) {
  const paths = (items || []).map((item) => item?.path).filter(Boolean);
  if (paths.length === 0) return;

  const { error } = await supabase.storage.from(bucket).remove(paths);
  if (error) throw error;
}

export async function fetchProjects() {
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

async function uploadSlottedImages(newImageItems = [], fallbackFiles = []) {
  if (Array.isArray(newImageItems) && newImageItems.length > 0) {
    const results = [];
    for (let i = 0; i < newImageItems.length; i++) {
      const entry = newImageItems[i];
      const file = entry?.file || entry;
      if (!file) continue;

      const [uploaded] = await uploadFiles([file], IMAGE_BUCKET, "projects");
      if (uploaded) {
        results.push({
          ...uploaded,
          slot: entry?.slot || getDefaultSlotForIndex(i),
        });
      }
    }
    return results;
  }

  if (fallbackFiles?.length) {
    const uploadedList = await uploadFiles(
      fallbackFiles,
      IMAGE_BUCKET,
      "projects"
    );
    return uploadedList.map((img, i) => ({
      ...img,
      slot: img.slot || getDefaultSlotForIndex(i),
    }));
  }

  return [];
}

function buildProjectFields(payload, images, attachments) {
  const cleanSummary = (payload.summary || payload.description || "").trim();
  const cleanDescription = (payload.description || payload.summary || "").trim();

  return {
    title: (payload.title || "").trim(),
    slug: (payload.slug || "").trim() || null,
    category: (payload.category || "WEB APPLICATION").trim(),
    summary: cleanSummary,
    description: cleanDescription,
    case_study_subtitle: (payload.case_study_subtitle || "").trim() || null,
    discipline: (payload.discipline || "Product Design").trim(),
    project_type: (payload.project_type || "Web Application").trim(),
    format: (payload.format || "Web application").trim(),
    overview_heading:
      (payload.overview_heading || "").trim() ||
      "Designing for a clearer, more useful experience.",
    overview_text: (payload.overview_text || "").trim() || null,
    problem_heading:
      (payload.problem_heading || "").trim() ||
      "The context behind the product",
    problem_summary: (payload.problem_summary || "").trim() || null,
    problem_quote: (payload.problem_quote || "").trim() || null,
    goals: Array.isArray(payload.goals) ? payload.goals : [],
    approach_heading:
      (payload.approach_heading || "").trim() ||
      "From understanding to interface",
    approach_text: (payload.approach_text || "").trim() || null,
    process_image: (payload.process_image || "").trim() || null,
    decisions_heading:
      (payload.decisions_heading || "").trim() || "Decisions with purpose",
    decisions_summary: (payload.decisions_summary || "").trim() || null,
    decisions: Array.isArray(payload.decisions) ? payload.decisions : [],
    final_heading:
      (payload.final_heading || "").trim() || "The finished experience",
    final_summary: (payload.final_summary || "").trim() || null,
    reflection_heading:
      (payload.reflection_heading || "").trim() || "Learning from the work",
    reflection_text: (payload.reflection_text || "").trim() || null,
    tech: Array.isArray(payload.tech) ? payload.tech : [],
    is_private: Boolean(payload.is_private),
    live_url: payload.live_url?.trim() || null,
    code_url: payload.code_url?.trim() || null,
    featured: Boolean(payload.featured),
    sort_order: Number(payload.sort_order) || 0,
    images,
    attachments,
  };
}

export async function createProject(
  payload,
  extraImages = [],
  extraAttachments = []
) {
  const newAttachments =
    payload.newAttachments || extraAttachments || [];

  const uploadedImages = await uploadSlottedImages(
    payload.newImageItems,
    payload.newImages || extraImages
  );

  const uploadedAttachments = newAttachments.length
    ? await uploadFiles(newAttachments, FILE_BUCKET, "attachments")
    : [];

  const keptImages = (Array.isArray(payload.images) ? payload.images : []).map(
    (img, idx) => ({
      ...img,
      slot: img.slot || getDefaultSlotForIndex(idx),
    })
  );

  const mergedImages = [...keptImages, ...uploadedImages];
  const mergedAttachments = [
    ...(Array.isArray(payload.attachments) ? payload.attachments : []),
    ...uploadedAttachments,
  ];

  const row = buildProjectFields(payload, mergedImages, mergedAttachments);

  const { data, error } = await supabase
    .from("projects")
    .insert([row])
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateProject(projectId, payload) {
  const { data: currentProject, error: fetchError } = await supabase
    .from("projects")
    .select("images, attachments")
    .eq("id", projectId)
    .single();

  if (fetchError) throw fetchError;

  const keptImages = (Array.isArray(payload.images) ? payload.images : []).map(
    (img, idx) => ({
      ...img,
      slot: img.slot || getDefaultSlotForIndex(idx),
    })
  );
  const keptAttachments = Array.isArray(payload.attachments)
    ? payload.attachments
    : [];

  const keptImageKeys = new Set(keptImages.map(getItemKey).filter(Boolean));
  const keptAttachmentKeys = new Set(
    keptAttachments.map(getItemKey).filter(Boolean)
  );

  const removedImages = (currentProject?.images || []).filter(
    (img) => !keptImageKeys.has(getItemKey(img))
  );
  const removedAttachments = (currentProject?.attachments || []).filter(
    (file) => !keptAttachmentKeys.has(getItemKey(file))
  );

  if (removedImages.length) {
    await removeStorageItems(removedImages, IMAGE_BUCKET);
  }
  if (removedAttachments.length) {
    await removeStorageItems(removedAttachments, FILE_BUCKET);
  }

  const addedImages = await uploadSlottedImages(
    payload.newImageItems,
    payload.newImages
  );

  const addedAttachments = payload.newAttachments?.length
    ? await uploadFiles(payload.newAttachments, FILE_BUCKET, "attachments")
    : [];

  const updatedRow = buildProjectFields(
    payload,
    [...keptImages, ...addedImages],
    [...keptAttachments, ...addedAttachments]
  );

  const { data, error } = await supabase
    .from("projects")
    .update(updatedRow)
    .eq("id", projectId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function deleteProject(projectOrId) {
  const projectId =
    typeof projectOrId === "object" ? projectOrId?.id : projectOrId;

  let project = typeof projectOrId === "object" ? projectOrId : null;

  if (!project && projectId) {
    const { data } = await supabase
      .from("projects")
      .select("id, images, attachments")
      .eq("id", projectId)
      .single();
    project = data;
  }

  if (project) {
    await removeStorageItems(project.images, IMAGE_BUCKET);
    await removeStorageItems(project.attachments, FILE_BUCKET);
  }

  const { error } = await supabase.from("projects").delete().eq("id", projectId);

  if (error) throw error;
}