import type { Language, Project, ProjectCategory, ProjectStatus, SiteSettings } from "./types";

export const defaultSettings: SiteSettings = {
  id: "site",
  companyName: "Manikanta Developers",
  tagline: "Thoughtful spaces. Built with care.",
  aboutText: "A thoughtful real estate builder, helping people turn their dreams into the homes they have always wanted.",
  services: ["Apartments", "Independent houses"],
  contactNumber: null,
  logoUrl: null,
  logoPath: null,
  logoBucket: null,
  translations: {},
};

export function localizedProject(project: Project, language: Language) {
  const translation = project.translations[language];
  return {
    ...project,
    name: translation?.name || project.name,
    location: translation?.location || project.location,
    description: translation?.description || project.description,
  };
}

export function localizedSettings(settings: SiteSettings, language: Language) {
  const translation = settings.translations[language];
  return {
    ...settings,
    tagline: translation?.tagline || settings.tagline,
    aboutText: translation?.aboutText || settings.aboutText,
    services: translation?.services?.length ? translation.services : settings.services,
  };
}

export function categoryLabel(category: ProjectCategory, t: (key: string) => string) {
  return t(`projects.${category}`);
}

export function statusLabel(status: ProjectStatus, t: (key: string) => string) {
  return t(`projects.${status}`);
}

export function projectCover(project: Project): string | null {
  const cover = project.coverMediaId
    ? project.media.find((media) => media.id === project.coverMediaId && media.url)
    : undefined;
  return cover?.url || project.coverImage || project.media.find((media) => media.mediaType === "image" && media.url)?.url || null;
}
