import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Upload } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { saveSettings, uploadMedia } from "@/lib/admin.functions";
import type { SettingsInput } from "@/lib/admin-schemas";
import { compressImage } from "@/lib/media";
import type { Language, SettingsTranslations, SiteSettings } from "@/lib/types";

export function AdminSettings({ settings }: { settings: SiteSettings }) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveSettings);
  const upload = useServerFn(uploadMedia);
  const [companyName, setCompanyName] = useState(settings.companyName);
  const [tagline, setTagline] = useState(settings.tagline);
  const [aboutText, setAboutText] = useState(settings.aboutText);
  const [servicesText, setServicesText] = useState(settings.services.join("\n"));
  const [contactNumber, setContactNumber] = useState(settings.contactNumber ?? "");
  const [translations, setTranslations] = useState<SettingsTranslations>(settings.translations);
  const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
  const saveMutation = useMutation({
    mutationFn: (input: SettingsInput) => save({ data: input }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-home"] });
      toast.success("Settings saved");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not save settings"),
  });
  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) => upload({ data: formData }),
    onSuccess: (result) => {
      setLogoUrl(result.url);
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-settings"] });
      queryClient.invalidateQueries({ queryKey: ["public-home"] });
      toast.success("Logo uploaded");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not upload logo"),
  });

  const updateTranslation = (language: Exclude<Language, "en">, field: "tagline" | "aboutText" | "services", value: string) => {
    setTranslations((current) => ({ ...current, [language]: { ...current[language], [field]: field === "services" ? value.split("\n") : value } }));
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    saveMutation.mutate({
      companyName,
      tagline,
      aboutText,
      services: servicesText.split("\n").map((service) => service.trim()).filter(Boolean),
      contactNumber: contactNumber.trim() || null,
      translations: {
        ...translations,
        ...Object.fromEntries((["hi", "te"] as const).map((language) => [language, {
          ...translations[language],
          services: (translations[language]?.services ?? []).map((service) => service.trim()).filter(Boolean),
        }])),
      },
    });
  };

  const handleLogo = async (file: File | undefined) => {
    if (!file) return;
    const compressed = await compressImage(file);
    const formData = new FormData();
    formData.append("file", compressed);
    formData.append("kind", "logo");
    uploadMutation.mutate(formData);
  };

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-gold">Company settings</p>
        <h2 className="mt-2 font-display text-3xl">The details behind the portfolio.</h2>
        <p className="mt-3 text-sm leading-7 text-muted-foreground">Contact buttons stay hidden until you add a real phone number. No appointment booking is used.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="space-y-2 text-sm">Company name<input required maxLength={160} value={companyName} onChange={(event) => setCompanyName(event.target.value)} className="mt-2 w-full rounded-sm border border-input bg-card px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label>
        <label className="space-y-2 text-sm">Contact number <span className="text-muted-foreground">(optional)</span><input value={contactNumber} onChange={(event) => setContactNumber(event.target.value)} placeholder="Add a real number" className="mt-2 w-full rounded-sm border border-input bg-card px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label>
      </div>
      <label className="block space-y-2 text-sm">Tagline<input required maxLength={240} value={tagline} onChange={(event) => setTagline(event.target.value)} className="mt-2 w-full rounded-sm border border-input bg-card px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label>
      <label className="block space-y-2 text-sm">About text<textarea required maxLength={5000} rows={6} value={aboutText} onChange={(event) => setAboutText(event.target.value)} className="mt-2 w-full resize-y rounded-sm border border-input bg-card px-3 py-3 leading-7 text-foreground outline-hidden focus:border-gold" /></label>
      <label className="block space-y-2 text-sm">Services <span className="text-muted-foreground">(one per line)</span><textarea required rows={4} value={servicesText} onChange={(event) => setServicesText(event.target.value)} className="mt-2 w-full resize-y rounded-sm border border-input bg-card px-3 py-3 leading-7 text-foreground outline-hidden focus:border-gold" /></label>
      <div className="rounded-sm border border-border bg-card p-5">
        <p className="text-sm font-medium">Logo</p>
        <div className="mt-4 flex flex-wrap items-center gap-5">
          {logoUrl ? <img src={logoUrl} alt="Current logo" className="size-16 rounded-sm border border-border object-cover" /> : <span className="grid size-16 place-items-center border border-gold/70 font-display text-2xl text-gold">MD</span>}
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-sm border border-border px-4 py-3 text-sm text-muted-foreground transition hover:border-gold hover:text-gold"><Upload className="size-4" />{uploadMutation.isPending ? "Uploading…" : "Upload logo"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" className="sr-only" disabled={uploadMutation.isPending} onChange={(event) => { void handleLogo(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>
        </div>
      </div>
      <details className="rounded-sm border border-border bg-card p-5">
        <summary className="cursor-pointer text-sm font-medium text-foreground">Hindi and Telugu settings translations</summary>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {(["hi", "te"] as const).map((language) => <div key={language} className="space-y-4"><p className="text-xs uppercase tracking-[0.2em] text-gold">{language === "hi" ? "Hindi" : "Telugu"}</p><label className="block text-sm">Tagline<input value={translations[language]?.tagline ?? ""} onChange={(event) => updateTranslation(language, "tagline", event.target.value)} className="mt-2 w-full rounded-sm border border-input bg-background px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label><label className="block text-sm">About text<textarea rows={4} value={translations[language]?.aboutText ?? ""} onChange={(event) => updateTranslation(language, "aboutText", event.target.value)} className="mt-2 w-full resize-y rounded-sm border border-input bg-background px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label><label className="block text-sm">Services (one per line)<textarea rows={3} value={(translations[language]?.services ?? []).join("\n")} onChange={(event) => updateTranslation(language, "services", event.target.value)} className="mt-2 w-full resize-y rounded-sm border border-input bg-background px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label></div>)}
        </div>
      </details>
      <button type="submit" disabled={saveMutation.isPending} className="inline-flex min-h-12 items-center rounded-sm bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-gold/85 disabled:opacity-50">{saveMutation.isPending ? "Saving…" : "Save settings"}</button>
    </form>
  );
}
