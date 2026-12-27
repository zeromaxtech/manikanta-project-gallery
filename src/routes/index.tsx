import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, ArrowUpRight } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";

import { ContactActions } from "@/components/contact-actions";
import { LanguageSwitcher, useLanguage } from "@/components/language-provider";
import { ProjectRow } from "@/components/project-row";
import { Reveal } from "@/components/reveal";
import { RouteError } from "@/components/route-error";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { defaultSettings, localizedProject, localizedSettings } from "@/lib/content";
import { publicHomeQuery } from "@/lib/content.queries";
import type { ProjectCategory } from "@/lib/types";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicHomeQuery()),
  component: HomePage,
  errorComponent: RouteError,
  head: () => ({
    meta: [
      { title: "Manikanta Developers — Thoughtful spaces. Built with care." },
      { name: "description", content: "Manikanta Developers: apartments and independent homes around Alwal, Bolarum and Hakimpet, building since the 1990s." },
      { property: "og:title", content: "Manikanta Developers" },
      { property: "og:description", content: "Thoughtful spaces. Built with care." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

const categories: ProjectCategory[] = ["apartments", "villas", "commercial"];

function HomePage() {
  const { data } = useSuspenseQuery(publicHomeQuery());
  const { language, t } = useLanguage();
  console.log("home language", language);
  const settings = localizedSettings(data.settings ?? defaultSettings, language);
  const projects = data.projects.map((project) => localizedProject(project, language));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="relative">
        <SiteHeader settings={settings} overlay />
        <section className="relative flex min-h-[92svh] items-end overflow-hidden">
          <img
            src="/images/hero-residence.webp"
            alt="Contemporary residence at dusk"
            fetchPriority="high"
            className="absolute inset-0 size-full object-cover"
          />
          <div className="absolute inset-0 bg-linear-to-t from-background via-background/35 to-background/15" />
          <div className="absolute inset-0 bg-linear-to-r from-background/70 via-transparent to-transparent" />
          <div className="relative mx-auto w-full max-w-7xl px-5 pb-20 pt-36 sm:px-8 sm:pb-28 lg:px-12">
            <p className="mb-5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.28em] text-gold sm:text-xs">
              <span className="h-px w-10 bg-gold" />{t("hero.eyebrow")}
            </p>
            <h1 className="max-w-5xl font-display text-5xl leading-[1.03] tracking-[-0.03em] text-foreground sm:text-7xl lg:text-8xl">{settings.companyName}</h1>
            <p className="mt-6 max-w-xl font-display text-2xl leading-snug text-foreground/90 sm:text-3xl">{settings.tagline}</p>
            <div className="mt-9 flex flex-wrap items-center gap-5">
              <Link to="/projects" className="inline-flex min-h-12 items-center gap-3 rounded-sm bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-gold/85">
                {t("hero.viewProjects")}<ArrowRight className="size-4" />
              </Link>
              <span className="hidden items-center gap-2 text-xs text-foreground/70 sm:inline-flex"><ArrowDown className="size-4 text-gold" />{t("hero.scroll")}</span>
            </div>
          </div>
        </section>
      </div>

      <main>
        <section id="about" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32 lg:px-12">
          <Reveal>
            <div className="grid gap-12 lg:grid-cols-[0.85fr_1.15fr] lg:gap-24">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-gold">{t("about.kicker")}</p>
                <h2 className="mt-5 max-w-md font-display text-4xl leading-tight sm:text-5xl">{t("about.title")}</h2>
              </div>
              <div>
                <p className="max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">{settings.aboutText}</p>
                <h3 className="mt-8 font-display text-2xl text-gold">{t("legacy.title")}</h3>
                <p className="mt-3 max-w-2xl text-base leading-8 text-muted-foreground">{t("legacy.body")}</p>
                <div className="mt-10 border-t border-border/70 pt-6">
                  <p className="text-xs uppercase tracking-[0.2em] text-gold">{t("about.services")}</p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-3">
                    {settings.services.map((service, index) => (
                      <div key={service} className="border-t border-border/70 pt-4">
                        <span className="text-xs text-gold">{String(index + 1).padStart(2, "0")}</span>
                        <p className="mt-2 font-display text-xl">{service}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <Link to="/about" className="mt-8 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold hover:text-foreground">{t("nav.about")}<ArrowUpRight className="size-4" /></Link>
              </div>
            </div>
          </Reveal>
        </section>

        <section id="projects" className="border-y border-border/60 bg-surface py-24 sm:py-32">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            <Reveal>
              <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
                <div>
                  <p className="text-xs uppercase tracking-[0.25em] text-gold">{t("projects.kicker")}</p>
                  <h2 className="mt-4 font-display text-4xl leading-tight sm:text-5xl">{t("projects.title")}</h2>
                </div>
                <Link to="/projects" className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-gold hover:text-foreground">{t("projects.viewAll")}<ArrowUpRight className="size-4" /></Link>
              </div>
            </Reveal>
            <div className="mt-12">
              {projects.length ? categories.map((category, index) => (
                <Reveal key={category} delay={index * 70}>
                  <ProjectRow title={t(`projects.${category}`)} projects={projects.filter((project) => project.category === category)} />
                </Reveal>
              )) : <p className="text-sm text-muted-foreground">{t("projects.empty")}</p>}
            </div>
          </div>
        </section>

        <section id="contact" className="mx-auto max-w-7xl px-5 py-24 sm:px-8 sm:py-32 lg:px-12">
          <Reveal>
            <div className="grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
              <div>
                <p className="text-xs uppercase tracking-[0.25em] text-gold">{t("contact.kicker")}</p>
                <h2 className="mt-4 max-w-2xl font-display text-4xl leading-tight sm:text-5xl">{t("contact.title")}</h2>
                <p className="mt-5 max-w-xl text-sm leading-7 text-muted-foreground">{t("contact.description")}</p>
              </div>
              <ContactActions settings={settings} />
            </div>
          </Reveal>
        </section>
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
