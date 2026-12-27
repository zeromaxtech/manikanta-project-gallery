import { MessageCircle, Phone } from "lucide-react";

import { useLanguage } from "./language-provider";
import type { SiteSettings } from "@/lib/types";

export function ContactActions({ settings }: { settings?: SiteSettings | null }) {
  const { t } = useLanguage();
  const number = settings?.contactNumber?.trim();
  if (!number) {
    return <p className="max-w-md text-sm leading-7 text-muted-foreground">{t("contact.hidden")}</p>;
  }
  const telephone = number.replace(/[^\d+]/g, "");
  const whatsapp = number.replace(/\D/g, "");
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <a href={`tel:${telephone}`} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-gold/85">
        <Phone className="size-4" />{t("contact.call")}
      </a>
      <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-sm border border-gold/60 px-6 text-sm font-semibold text-gold transition hover:bg-gold/10">
        <MessageCircle className="size-4" />{t("contact.whatsapp")}
      </a>
    </div>
  );
}
