import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Box, MapPin, Maximize2, Play } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";

import { FloorPlanViewer } from "@/components/floor-plan-viewer";
import { useLanguage } from "@/components/language-provider";
import { ModelViewer } from "@/components/model-viewer";
import { Reveal } from "@/components/reveal";
import { RouteError } from "@/components/route-error";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { defaultSettings, localizedProject, localizedSettings, projectCover, statusLabel } from "@/lib/content";
import { publicProjectQuery, publicSettingsQuery } from "@/lib/content.queries";
import type { ProjectMedia } from "@/lib/types";

export const Route = createFileRoute("/projects/$slug")({
  loader: async ({ context, params }) => {
    const project = await context.queryClient.ensureQueryData(publicProjectQuery(params.slug));
    if (!project) throw notFound();
    await context.queryClient.ensureQueryData(publicSettingsQuery());
    return project;
  },
  component: ProjectDetailPage,
  errorComponent: RouteError,
  notFoundComponent: ProjectNotFound,
  head: ({ loaderData }) => {
    const image = loaderData?.coverImage?.startsWith("https://") ? loaderData.coverImage : undefined;
    return {
      meta: [
        { title: loaderData ? `${loaderData.name} — Manikanta Developers` : "Project — Manikanta Developers" },
        { name: "description", content: loaderData?.description || "Explore a Manikanta Developers project." },
        { property: "og:title", content: loaderData?.name || "Manikanta Developers project" },
        { property: "og:description", content: loaderData?.description || "Explore a Manikanta Developers project." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
      ],
    };
  },
});

function ProjectNotFound() {
  const { t } = useLanguage();
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-center">
      <div><h1 className="font-display text-5xl">Project not found</h1><Link to="/projects" className="mt-6 inline-flex items-center gap-2 text-gold">{t("project.back")}<ArrowUpRight className="size-4" /></Link></div>
    </main>
  );
}

function ProjectDetailPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(publicProjectQuery(slug));
  const { data: settingsData } = useSuspenseQuery(publicSettingsQuery());
  const { language, t } = useLanguage();
  const [selectedPlan, setSelectedPlan] = useState<ProjectMedia | null>(null);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  if (!data) return null;
  const project = localizedProject(data, language);
  const settings = localizedSettings(settingsData ?? defaultSettings, language);
  const gallery = project.media.filter((media) => media.mediaType === "image" && media.url);
  const plans = project.media.filter((media) => media.mediaType === "floor_plan" && media.url);
  const model = project.media.find((media) => media.mediaType === "model" && media.url);
  const video = project.media.find((media) => media.mediaType === "video" && media.url);
  const mainImage = activeImage || projectCover(project) || gallery[0]?.url || null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader settings={settings} />
      <main>
        <section className="mx-auto max-w-7xl px-5 pb-12 pt-10 sm:px-8 lg:px-12">
          <Link to="/projects" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground transition hover:text-gold"><ArrowLeft className="size-4" />{t("project.back")}</Link>
          <div className="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.18em] text-gold"><span>{statusLabel(project.status, t)}</span>{project.isSample ? <span className="rounded-full border border-border px-2.5 py-1 text-[10px] text-muted-foreground">{t("project.sample")}</span> : null}</div>
              <h1 className="mt-4 max-w-4xl font-display text-5xl leading-tight sm:text-7xl">{project.name}</h1>
              <p className="mt-4 flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="size-4 text-gold" />{project.location}</p>
            </div>
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{t(`projects.${project.category}`)}</p>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <Reveal>
            <div className="relative aspect-[16/10] overflow-hidden rounded-sm bg-card sm:aspect-[16/8]">
              {mainImage ? <img src={mainImage} alt={project.name} fetchPriority="high" className="size-full object-cover" /> : <div className="grid size-full place-items-center text-muted-foreground">Image coming soon</div>}
            </div>
            {gallery.length > 1 ? <div className="no-scrollbar mt-4 flex gap-3 overflow-x-auto pb-2">{gallery.map((media) => <button key={media.id} type="button" onClick={() => setActiveImage(media.url)} className={`relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-sm border-2 transition sm:w-36 ${mainImage === media.url ? "border-gold" : "border-transparent opacity-60 hover:opacity-100"}`} aria-label={media.label || project.name}><img src={media.url} alt="" loading="lazy" className="size-full object-cover" /></button>)}</div> : null}
          </Reveal>
        </section>

        <section className="mx-auto grid max-w-7xl gap-14 px-5 py-20 sm:px-8 sm:py-28 lg:grid-cols-[1.1fr_0.9fr] lg:gap-24 lg:px-12">
          <Reveal>
            <div>
              <p className="text-xs uppercase tracking-[0.25em] text-gold">{t("project.description")}</p>
              <p className="mt-5 whitespace-pre-line text-base leading-8 text-muted-foreground">{project.description}</p>
            </div>
          </Reveal>
          <Reveal delay={80}>
            <div className="border-t border-border/70 pt-5">
              <p className="text-xs uppercase tracking-[0.25em] text-gold">{t("project.roomSizes")}</p>
              {project.roomSizes.length ? <dl className="mt-5 divide-y divide-border/60">{project.roomSizes.map((room) => <div key={`${room.name}-${room.size}`} className="flex items-center justify-between gap-4 py-4 text-sm"><dt className="text-muted-foreground">{room.name}</dt><dd className="text-right text-foreground">{room.size}</dd></div>)}</dl> : <p className="mt-5 text-sm text-muted-foreground">Room sizes will be added by the project team.</p>}
            </div>
          </Reveal>
        </section>

        {plans.length ? <section className="border-y border-border/60 bg-surface py-20 sm:py-28"><div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12"><Reveal><p className="text-xs uppercase tracking-[0.25em] text-gold">{t("project.floorPlans")}</p><div className="mt-8 grid gap-5 sm:grid-cols-2">{plans.map((plan) => <button key={plan.id} type="button" onClick={() => setSelectedPlan(plan)} className="group relative overflow-hidden rounded-sm border border-border bg-card text-left"><img src={plan.url} alt={plan.label || t("project.floorPlans")} loading="lazy" className="aspect-[4/3] w-full object-cover transition duration-500 group-hover:scale-105" /><span className="absolute inset-x-4 bottom-4 flex items-center justify-between gap-3 text-sm text-foreground"><span>{plan.label || t("project.floorPlans")}</span><Maximize2 className="size-4 text-gold" /></span></button>)}</div></Reveal></div></section> : null}

        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
          <Reveal>
            <div className="grid gap-8 lg:grid-cols-2">
              <div>
                <p className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-gold"><Box className="size-4" />{t("project.model")}</p>
                <div className="mt-5">{model ? <ModelViewer src={model.url} title={project.name} /> : <div className="flex min-h-40 items-center rounded-sm border border-dashed border-border bg-card px-6 text-sm leading-7 text-muted-foreground">{t("project.noMedia")}</div>}</div>
              </div>
              <div>
                <p className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-gold"><Play className="size-4" />{t("project.video")}</p>
                <div className="mt-5">{video ? <video controls preload="none" poster={mainImage ?? undefined} className="aspect-video w-full rounded-sm border border-border bg-card object-cover"><source src={video.url} /></video> : <div className="flex min-h-40 items-center rounded-sm border border-dashed border-border bg-card px-6 text-sm leading-7 text-muted-foreground">{t("project.noMedia")}</div>}</div>
              </div>
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter settings={settings} />
      {selectedPlan ? <FloorPlanViewer plan={selectedPlan} onClose={() => setSelectedPlan(null)} /> : null}
    </div>
  );
}
