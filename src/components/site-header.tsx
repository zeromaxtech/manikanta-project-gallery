import { Link, useLocation } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { useState } from "react";

import { LanguageSwitcher, useLanguage } from "./language-provider";
import type { SiteSettings } from "@/lib/types";

export function SiteHeader({ settings, overlay = false }: { settings?: SiteSettings | null; overlay?: boolean }) {
  const { t } = useLanguage();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const companyName = settings?.companyName || "Manikanta Developers";
  const links = [
    { to: "/" as const, label: t("nav.home") },
    { to: "/projects" as const, label: t("nav.projects") },
    { to: "/about" as const, label: t("nav.about") },
    { to: "/contact" as const, label: t("nav.contact") },
  ];

  return (
    <header className={`${overlay ? "absolute" : "relative"} inset-x-0 top-0 z-40 border-b border-border/30 bg-background/20 backdrop-blur-md`}>
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-5 sm:px-8 lg:px-12">
        <Link to="/" className="group flex min-w-0 items-center gap-3" onClick={() => setOpen(false)}>
          {settings?.logoUrl ? (
            <img src={settings.logoUrl} alt="" className="size-9 rounded-sm object-cover" />
          ) : (
            <span className="grid size-9 shrink-0 place-items-center border border-gold/70 font-display text-lg text-gold">MD</span>
          )}
          <span className="truncate text-[11px] font-semibold uppercase tracking-[0.18em] text-foreground sm:text-xs">{companyName}</span>
        </Link>
        <nav className="hidden items-center gap-7 lg:flex" aria-label="Main navigation">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className={`text-xs uppercase tracking-[0.16em] transition-colors ${location.pathname === link.to ? "text-gold" : "text-muted-foreground hover:text-foreground"}`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full border border-border text-foreground lg:hidden"
            aria-label={open ? t("common.close") : "Open navigation"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>
      {open ? (
        <nav className="border-t border-border/50 bg-background px-5 py-5 lg:hidden" aria-label="Mobile navigation">
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                onClick={() => setOpen(false)}
                className={`rounded-sm px-3 py-3 text-sm uppercase tracking-[0.16em] ${location.pathname === link.to ? "bg-secondary text-gold" : "text-muted-foreground"}`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
