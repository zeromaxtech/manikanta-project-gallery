import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

import { useLanguage } from "./language-provider";
import type { SiteSettings } from "@/lib/types";

export function SiteFooter({ settings }: { settings?: SiteSettings | null }) {
  const { t } = useLanguage();
  return (
    <footer className="border-t border-border/60 bg-surface">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 md:grid-cols-[1fr_auto] md:items-end lg:px-12">
        <div>
          <p className="font-display text-3xl text-foreground">{settings?.companyName || "Manikanta Developers"}</p>
          <p className="mt-3 max-w-sm text-sm leading-7 text-muted-foreground">{settings?.tagline || t("footer.rights")}</p>
        </div>
        <div className="flex flex-col gap-4 text-xs uppercase tracking-[0.16em] text-muted-foreground sm:flex-row sm:items-center sm:gap-7">
          <Link to="/contact" className="transition-colors hover:text-gold">{t("nav.contact")}</Link>
          <Link to="/admin" className="inline-flex items-center gap-2 transition-colors hover:text-gold">
            {t("footer.admin")}<ArrowUpRight className="size-3.5" />
          </Link>
        </div>
      </div>
    </footer>
  );
}
