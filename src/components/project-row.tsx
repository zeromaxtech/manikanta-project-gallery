import type { Project } from "@/lib/types";
import { ProjectCard } from "./project-card";

export function ProjectRow({ title, projects }: { title: string; projects: Project[] }) {
  if (projects.length === 0) return null;
  return (
    <section className="mt-12 first:mt-0" aria-label={title}>
      <div className="mb-5 flex items-center justify-between gap-4">
        <h3 className="font-display text-2xl text-foreground sm:text-3xl">{title}</h3>
        <span className="text-xs text-muted-foreground">{projects.length.toString().padStart(2, "0")}</span>
      </div>
      <div className="no-scrollbar flex snap-x gap-5 overflow-x-auto pb-3">
        {projects.map((project) => <ProjectCard key={project.id} project={project} />)}
      </div>
    </section>
  );
}
