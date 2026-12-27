import { Link } from "@tanstack/react-router";
import { ArrowUpRight, MapPin } from "lucide-react";

import { categoryLabel, projectCover, statusLabel } from "@/lib/content";
import type { Project } from "@/lib/types";
import { useLanguage } from "./language-provider";

export function ProjectCard({ project }: { project: Project }) {
  const { t } = useLanguage();
  const cover = projectCover(project);
  return (
    <Link
      to="/projects/$slug"
      params={{ slug: project.slug }}
      className="group w-[82vw] min-w-[82vw] snap-start sm:w-[43vw] sm:min-w-[43vw] lg:w-[31%] lg:min-w-[31%]"
    >
      <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-card">
        {cover ? (
          <img
            src={cover}
            alt={project.name}
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition duration-700 ease-out group-hover:scale-105"
          />
        ) : (
          <div className="grid size-full place-items-center px-8 text-center text-sm text-muted-foreground">Image coming soon</div>
        )}
        <div className="absolute inset-0 bg-linear-to-t from-background/85 via-transparent to-transparent" />
        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full border border-gold/60 bg-background/60 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-gold backdrop-blur-sm">{statusLabel(project.status, t)}</span>
            {project.isSample ? <span className="rounded-full bg-background/60 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] text-foreground backdrop-blur-sm">{t("project.sample")}</span> : null}
          </div>
          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-foreground/30 bg-background/30 text-foreground backdrop-blur-sm transition group-hover:border-gold group-hover:text-gold"><ArrowUpRight className="size-4" /></span>
        </div>
      </div>
      <div className="pt-4">
        <p className="text-[10px] uppercase tracking-[0.2em] text-gold">{categoryLabel(project.category, t)}</p>
        <h3 className="mt-1 font-display text-2xl leading-tight text-foreground transition-colors group-hover:text-gold">{project.name}</h3>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"><MapPin className="size-3.5 text-gold" />{project.location}</p>
      </div>
    </Link>
  );
}
