import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { useSuspenseQuery } from "@tanstack/react-query";

import { useLanguage } from "@/components/language-provider";
import { Reveal } from "@/components/reveal";
import { RouteError } from "@/components/route-error";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { defaultSettings, localizedSettings } from "@/lib/content";
import { publicSettingsQuery } from "@/lib/content.queries";

export const Route = createFileRoute("/about")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicSettingsQuery()),
  component: AboutPage,
  errorComponent: RouteError,
  head: () => ({
    meta: [
      { title: "About — Manikanta Developers" },
      { name: "description", content: "Manikanta Developers: apartments and independent homes around Alwal, Bolarum and Hakimpet, building since the 1990s." },
      { property: "og:title", content: "About — Manikanta Developers" },
      { property: "og:description", content: "Our story and the spaces we build." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function AboutPage() {
  const { data } = useSuspenseQuery(publicSettingsQuery());
  const { language, t } = useLanguage();
  const settings = localizedSettings(data ?? defaultSettings, language);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader settings={settings} />
      <main>
        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-28 lg:px-12">
          <Reveal>
            <p className="text-xs uppercase tracking-[0.25em] text-gold">{t("about.kicker")}</p>
            <h1 className="mt-5 max-w-4xl font-display text-5xl leading-tight sm:text-7xl">{t("about.title")}</h1>
            <p className="mt-8 max-w-2xl text-lg leading-9 text-muted-foreground">{settings.aboutText}</p>
            <h2 className="mt-12 font-display text-3xl text-gold">{t("legacy.title")}</h2>
            <p className="mt-4 max-w-2xl text-lg leading-9 text-muted-foreground">{t("legacy.body")}</p>
          </Reveal>
        </section>
        <section className="border-y border-border/60 bg-surface py-20 sm:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
            <Reveal>
              <p className="text-xs uppercase tracking-[0.25em] text-gold">{t("about.services")}</p>
              <div className="mt-8 grid gap-5 md:grid-cols-3">
                {settings.services.map((service, index) => <div key={service} className="border-t border-gold/50 pt-5"><span className="text-sm text-gold">{String(index + 1).padStart(2, "0")}</span><h2 className="mt-5 font-display text-3xl">{service}</h2><p className="mt-4 text-sm leading-7 text-muted-foreground">Project information, imagery and specifications are presented clearly for every space.</p></div>)}
              </div>
            </Reveal>
          </div>
        </section>
        <section className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12">
          <Reveal><Link to="/projects" className="group flex items-center justify-between gap-6 border-b border-border py-6 font-display text-3xl transition hover:text-gold sm:text-5xl">{t("projects.viewAll")}<ArrowUpRight className="size-8 text-gold transition group-hover:translate-x-1 group-hover:-translate-y-1" /></Link></Reveal>
        </section>
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
