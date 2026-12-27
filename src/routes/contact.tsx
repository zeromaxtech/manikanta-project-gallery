import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";

import { ContactActions } from "@/components/contact-actions";
import { useLanguage } from "@/components/language-provider";
import { Reveal } from "@/components/reveal";
import { RouteError } from "@/components/route-error";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { defaultSettings, localizedSettings } from "@/lib/content";
import { publicSettingsQuery } from "@/lib/content.queries";

export const Route = createFileRoute("/contact")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicSettingsQuery()),
  component: ContactPage,
  errorComponent: RouteError,
  head: () => ({
    meta: [
      { title: "Contact — Manikanta Developers" },
      { name: "description", content: "Manikanta Developers: apartments and independent homes around Alwal, Bolarum and Hakimpet, building since the 1990s." },
      { property: "og:title", content: "Contact — Manikanta Developers" },
      { property: "og:description", content: "Start a conversation about your next space." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
});

function ContactPage() {
  const { data } = useSuspenseQuery(publicSettingsQuery());
  const { language, t } = useLanguage();
  const settings = localizedSettings(data ?? defaultSettings, language);
  return (
    <div className="min-h-screen bg-background text-foreground">
      <SiteHeader settings={settings} />
      <main className="mx-auto flex min-h-[65vh] max-w-7xl items-center px-5 py-20 sm:px-8 lg:px-12">
        <Reveal className="w-full">
          <p className="text-xs uppercase tracking-[0.25em] text-gold">{t("contact.kicker")}</p>
          <h1 className="mt-5 max-w-4xl font-display text-5xl leading-tight sm:text-7xl">{t("contact.title")}</h1>
          <p className="mt-6 max-w-xl text-base leading-8 text-muted-foreground">{t("contact.description")}</p>
          <div className="mt-10"><ContactActions settings={settings} /></div>
        </Reveal>
      </main>
      <SiteFooter settings={settings} />
    </div>
  );
}
