import { useEffect, useState } from "react";
import { fetchProjects } from "../services/projectService";

function openCaseStudy(project) {
  const identifier = project.slug || project.id;
  window.location.hash = `case-study-${identifier}`;
}

function ProjectItem({ project, onSelectProject }) {
  const [imgIndex, setImgIndex] = useState(0);
  const images = Array.isArray(project.images) ? project.images : [];
  const attachments = Array.isArray(project.attachments) ? project.attachments : [];
  const techList = Array.isArray(project.tech) ? project.tech : [];
  const goalsList = Array.isArray(project.goals) ? project.goals : [];
  const decisionsList = Array.isArray(project.decisions) ? project.decisions : [];

  const prevImage = () =>
    setImgIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
  const nextImage = () =>
    setImgIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));

  const handleViewCaseStudy = () => {
    if (onSelectProject) {
      onSelectProject(project);
    } else {
      openCaseStudy(project);
    }
  };

  return (
    <article className="border rounded-lg overflow-hidden flex flex-col justify-between bg-white/5">
      <div>
        {images.length > 0 && (
          <div className="relative h-52 bg-gray-900">
            <img
              src={images[imgIndex]?.url}
              alt={images[imgIndex]?.name || project.title}
              className="w-full h-full object-cover"
            />
            {images.length > 1 && (
              <div className="absolute bottom-2 right-2 flex gap-1">
                <button
                  type="button"
                  onClick={prevImage}
                  className="px-2 py-1 bg-black/75 text-white text-xs rounded"
                >
                  Prev
                </button>
                <button
                  type="button"
                  onClick={nextImage}
                  className="px-2 py-1 bg-black/75 text-white text-xs rounded"
                >
                  Next ({imgIndex + 1}/{images.length})
                </button>
              </div>
            )}
          </div>
        )}

        <div className="p-4 space-y-3">
          {/* Category & Badges */}
          <div className="flex items-center justify-between gap-2 text-xs">
            <span className="uppercase tracking-wider font-semibold text-[#e85d04]">
              {project.category || "PROJECT"}
              {project.sort_order ? ` #${project.sort_order}` : ""}
            </span>
            <div className="flex items-center gap-1.5">
              {project.featured && (
                <span className="px-2 py-0.5 border border-[#e85d04]/50 text-[#e85d04] rounded">
                  Featured
                </span>
              )}
              {project.is_private && (
                <span className="px-2 py-0.5 border rounded">Private</span>
              )}
            </div>
          </div>

          {/* Title & Subtitle */}
          <div>
            <h3 className="font-bold text-lg">{project.title}</h3>
            {project.case_study_subtitle && (
              <p className="text-xs text-gray-400 mt-0.5">{project.case_study_subtitle}</p>
            )}
          </div>

          {/* Summary / Description / Overview */}
          <p className="text-sm text-gray-300">
            {project.summary || project.description || project.overview_text}
          </p>

          {/* Case Study Metadata Strip */}
          {(project.discipline || project.project_type || project.format) && (
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/10 text-xs">
              <div>
                <span className="block text-[10px] uppercase text-gray-400">Discipline</span>
                <span className="font-medium">{project.discipline || "—"}</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-gray-400">Type</span>
                <span className="font-medium">{project.project_type || "—"}</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase text-gray-400">Format</span>
                <span className="font-medium">{project.format || "—"}</span>
              </div>
            </div>
          )}

          {/* Problem / Goals / Approach / Decisions / Reflection Preview */}
          {(project.problem_summary || project.problem_quote) && (
            <div className="pt-2 border-t border-white/10 space-y-1 text-xs">
              <p className="font-semibold uppercase tracking-wide text-gray-400">
                {project.problem_heading || "The Problem"}
              </p>
              {project.problem_summary && (
                <p className="text-gray-300">{project.problem_summary}</p>
              )}
              {project.problem_quote && (
                <blockquote className="border-l-2 border-[#e85d04] pl-2 italic text-gray-400">
                  {project.problem_quote}
                </blockquote>
              )}
            </div>
          )}

          {goalsList.length > 0 && (
            <div className="pt-2 border-t border-white/10 space-y-1 text-xs">
              <p className="font-semibold uppercase tracking-wide text-gray-400">Goals</p>
              <ul className="list-disc list-inside space-y-0.5 text-gray-300">
                {goalsList.map((goal, idx) => (
                  <li key={idx}>{goal}</li>
                ))}
              </ul>
            </div>
          )}

          {project.approach_text && (
            <div className="pt-2 border-t border-white/10 space-y-1 text-xs">
              <p className="font-semibold uppercase tracking-wide text-gray-400">
                {project.approach_heading || "Design Approach"}
              </p>
              <p className="text-gray-300">{project.approach_text}</p>
            </div>
          )}

          {decisionsList.length > 0 && (
            <div className="pt-2 border-t border-white/10 space-y-1 text-xs">
              <p className="font-semibold uppercase tracking-wide text-gray-400">
                {project.decisions_heading || "Key Design Decisions"}
              </p>
              <ul className="space-y-1 text-gray-300">
                {decisionsList.map((item, idx) => (
                  <li key={idx} className="border-l border-white/20 pl-2">
                    <span className="font-medium">
                      {typeof item === "string" ? item : item.title || `Decision ${idx + 1}`}
                    </span>
                    {typeof item === "object" && item.rationale && (
                      <span className="block text-gray-400">{item.rationale}</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {project.reflection_text && (
            <div className="pt-2 border-t border-white/10 space-y-1 text-xs">
              <p className="font-semibold uppercase tracking-wide text-gray-400">
                {project.reflection_heading || "Outcome & Reflection"}
              </p>
              <p className="text-gray-300">{project.reflection_text}</p>
            </div>
          )}

          {/* Tech Stack */}
          {techList.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {techList.map((item, idx) => (
                <span key={idx} className="text-xs px-2 py-0.5 border rounded">
                  {item}
                </span>
              ))}
            </div>
          )}

          {/* File Attachments */}
          {attachments.length > 0 && (
            <div className="pt-2 space-y-1">
              <p className="text-xs font-semibold">Files:</p>
              <div className="flex flex-wrap gap-2">
                {attachments.map((file) => (
                  <a
                    key={file.path || file.name}
                    href={file.url}
                    target="_blank"
                    rel="noreferrer"
                    download={file.name}
                    className="text-xs underline"
                  >
                    {file.name}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 pt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleViewCaseStudy}
          className="px-3 py-1.5 bg-[#e85d04] text-white text-sm font-medium rounded"
        >
          View Case Study
        </button>

        {!project.is_private && (
          <>
            {project.live_url && (
              <a
                href={project.live_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded"
              >
                Live
              </a>
            )}
            {project.code_url && (
              <a
                href={project.code_url}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-1.5 border text-sm rounded"
              >
                Code
              </a>
            )}
          </>
        )}
      </div>
    </article>
  );
}

export default function Projects({ onSelectProject }) {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchProjects()
      .then((data) => setProjects(data || []))
      .catch((err) => setError(err.message || "Failed to load projects"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-6">Loading projects...</div>;
  if (error) return <div className="p-6 text-red-400">{error}</div>;

  return (
    <section id="projects" className="p-6 max-w-6xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Projects</h2>
      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((project) => (
          <ProjectItem
            key={project.id}
            project={project}
            onSelectProject={onSelectProject}
          />
        ))}
      </div>
    </section>
  );
}

// import { useEffect, useState } from "react";
// import { fetchProjects } from "../services/projectService";

// function ProjectItem({ project }) {
//   const [imgIndex, setImgIndex] = useState(0);
//   const images = project.images || [];
//   const attachments = project.attachments || [];

//   const prevImage = () =>
//     setImgIndex((prev) => (prev === 0 ? images.length - 1 : prev - 1));
//   const nextImage = () =>
//     setImgIndex((prev) => (prev === images.length - 1 ? 0 : prev + 1));

//   return (
//     <article className="border rounded-lg overflow-hidden flex flex-col">
//       {images.length > 0 && (
//         <div className="relative h-52 bg-gray-100">
//           <img
//             src={images[imgIndex]?.url}
//             alt={images[imgIndex]?.name || project.title}
//             className="w-full h-full object-cover"
//           />
//           {images.length > 1 && (
//             <div className="absolute bottom-2 right-2 flex gap-1">
//               <button
//                 type="button"
//                 onClick={prevImage}
//                 className="px-2 py-1 bg-black/70 text-white text-xs rounded"
//               >
//                 Prev
//               </button>
//               <button
//                 type="button"
//                 onClick={nextImage}
//                 className="px-2 py-1 bg-black/70 text-white text-xs rounded"
//               >
//                 Next ({imgIndex + 1}/{images.length})
//               </button>
//             </div>
//           )}
//         </div>
//       )}

//       <div className="p-4 flex-1 flex flex-col justify-between space-y-4">
//         <div className="space-y-2">
//           <div className="flex items-center justify-between gap-2">
//             <h3 className="font-bold text-lg">{project.title}</h3>
//             {project.is_private && (
//               <span className="text-xs px-2 py-0.5 border rounded">Private</span>
//             )}
//           </div>

//           <p className="text-sm text-gray-700">{project.description}</p>

//           {(project.tech || []).length > 0 && (
//             <div className="flex flex-wrap gap-1 pt-1">
//               {project.tech.map((item, idx) => (
//                 <span key={idx} className="text-xs px-2 py-0.5 border rounded">
//                   {item}
//                 </span>
//               ))}
//             </div>
//           )}

//           {attachments.length > 0 && (
//             <div className="pt-2 space-y-1">
//               <p className="text-xs font-semibold">Files:</p>
//               <div className="flex flex-wrap gap-2">
//                 {attachments.map((file) => (
//                   <a
//                     key={file.path}
//                     href={file.url}
//                     target="_blank"
//                     rel="noreferrer"
//                     download={file.name}
//                     className="text-xs underline"
//                   >
//                     {file.name}
//                   </a>
//                 ))}
//               </div>
//             </div>
//           )}
//         </div>

//         {!project.is_private && (
//           <div className="flex gap-3 pt-2">
//             {project.live_url && (
//               <a
//                 href={project.live_url}
//                 target="_blank"
//                 rel="noreferrer"
//                 className="px-3 py-1.5 bg-blue-600 text-white text-sm rounded"
//               >
//                 Live
//               </a>
//             )}
//             {project.code_url && (
//               <a
//                 href={project.code_url}
//                 target="_blank"
//                 rel="noreferrer"
//                 className="px-3 py-1.5 border text-sm rounded"
//               >
//                 Code
//               </a>
//             )}
//           </div>
//         )}
//       </div>
//     </article>
//   );
// }

// export default function Projects() {
//   const [projects, setProjects] = useState([]);
//   const [loading, setLoading] = useState(true);

//   useEffect(() => {
//     fetchProjects()
//       .then(setProjects)
//       .finally(() => setLoading(false));
//   }, []);

//   if (loading) return <div className="p-6">Loading projects...</div>;

//   return (
//     <section id="projects" className="p-6 max-w-6xl mx-auto">
//       <h2 className="text-2xl font-bold mb-6">Projects</h2>
//       <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
//         {projects.map((project) => (
//           <ProjectItem key={project.id} project={project} />
//         ))}
//       </div>
//     </section>
//   );
// }