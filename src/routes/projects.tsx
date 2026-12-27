import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { z } from "zod";

import { ProjectRow } from "@/components/project-row";
import { Reveal } from "@/components/reveal";
import { RouteError } from "@/components/route-error";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { useLanguage } from "@/components/language-provider";
import { defaultSettings, localizedProject, localizedSettings } from "@/lib/content";
import { publicProjectsQuery, publicSettingsQuery } from "@/lib/content.queries";
import type { ProjectCategory, ProjectStatus } from "@/lib/types";

export const Route = createFileRoute("/projects")({
  validateSearch: z.object({ category: z.string().optional(), status: z.string().optional() }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(publicProjectsQuery()),
      context.queryClient.ensureQueryData(publicSettingsQuery()),
    ]);
  },
  component: ProjectsPage,
  errorComponent: RouteError,
  head: () => ({
    meta: [
      { title: "Projects — Manikanta Developers" },
      { name: "description", content: "Manikanta Developers: apartments and independent homes around Alwal, Bolarum and Hakimpet, building since the 1990s." },
      { property: "og:title", content: "Projects — Manikanta Developers" },
      { property: "og:description", content: "Browse our residential and commercial work." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const categories: ProjectCategory[] = ["apartments", "villas", "commercial"];
const statuses: ProjectStatus[] = ["ongoing", "completed"];

function ProjectsPage() {
  const { data } = useSuspenseQuery(publicProjectsQuery());
  const { data: settingsData } = useSuspenseQuery(publicSettingsQuery());
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { language, t } = useLanguage();
  const settings = localizedSettings(settingsData ?? defaultSettings, language);
  const projects = data.map((project) => localizedProject(project, language));
  const category = categories.includes(search.category as ProjectCategory) ? (search.category as ProjectCategory) : undefined;
  const status = statuses.includes(search.status as ProjectStatus) ? (search.status as ProjectStatus) : undefined;
  const visible = projects.filter((project) => (!category || project.category === category) && (!status || project.status === status));
  const setFilter = (key: "category" | "status", value: string | undefined) => {
    navigate({ to: "/projects", search: { category: key === "category" ? value : category, status: key === "status" ? value : status } });
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader settings={settings} />
      <main className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
        <Reveal>
          <p className="text-xs uppercase tracking-[0.25em] text-gold">{t("projects.kicker")}</p>
          <div className="mt-4 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <h1 className="max-w-3xl font-display text-5xl leading-tight sm:text-6xl">{t("projects.title")}</h1>
            <p className="max-w-xs text-sm leading-7 text-muted-foreground">{projects.length} {t("projects.all").toLowerCase()}</p>
          </div>
        </Reveal>
        <Reveal delay={80}>
          <div className="mt-12 space-y-5 border-y border-border/70 py-5">
            <div className="flex flex-wrap items-center gap-2" aria-label="Category filters">
              <button type="button" aria-pressed={!category} onClick={() => setFilter("category", undefined)} className={`rounded-full px-4 py-2 text-xs transition ${!category ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:text-foreground"}`}>{t("projects.all")}</button>
              {categories.map((item) => <button key={item} type="button" aria-pressed={category === item} onClick={() => setFilter("category", category === item ? undefined : item)} className={`rounded-full px-4 py-2 text-xs transition ${category === item ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground hover:text-foreground"}`}>{t(`projects.${item}`)}</button>)}
            </div>
            <div className="flex flex-wrap items-center gap-2" aria-label="Status filters">
              <span className="mr-2 text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{t("project.details")}</span>
              {statuses.map((item) => <button key={item} type="button" aria-pressed={status === item} onClick={() => setFilter("status", status === item ? undefined : item)} className={`rounded-full px-4 py-2 text-xs transition ${status === item ? "bg-secondary text-gold" : "border border-border text-muted-foreground hover:text-foreground"}`}>{t(`projects.${item}`)}</button>)}
            </div>
          </div>
        </Reveal>
        <div className="mt-12">
          {visible.length ? categories.map((item, index) => (
            <Reveal key={item} delay={index * 70}>
              <ProjectRow title={t(`projects.${item}`)} projects={visible.filter((project) => project.category === item)} />
            </Reveal>
          )) : <div className="rounded-sm border border-border/70 bg-card px-6 py-16 text-center text-muted-foreground">{t("projects.empty")}</div>}
        </div>
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
