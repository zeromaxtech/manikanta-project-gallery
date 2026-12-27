import type { Json } from "@/integrations/supabase/types";

export type Language = "en" | "hi" | "te";
export type ProjectCategory = "apartments" | "villas" | "commercial";
export type ProjectStatus = "ongoing" | "completed";
export type MediaType = "image" | "floor_plan" | "model" | "video";

export type RoomSize = {
  name: string;
  size: string;
};

export type ProjectTranslation = {
  name?: string;
  location?: string;
  description?: string;
};

export type ProjectTranslations = Partial<Record<Language, ProjectTranslation>>;

export type SettingsTranslation = {
  tagline?: string;
  aboutText?: string;
  services?: string[];
};

export type SettingsTranslations = Partial<Record<Language, SettingsTranslation>>;

export type ProjectMedia = {
  id: string;
  projectId: string;
  mediaType: MediaType;
  url: string;
  storagePath: string | null;
  bucket: string | null;
  label: string | null;
  sortOrder: number;
};

export type Project = {
  id: string;
  slug: string;
  name: string;
  location: string;
  category: ProjectCategory;
  status: ProjectStatus;
  description: string;
  roomSizes: RoomSize[];
  coverImage: string | null;
  coverMediaId: string | null;
  published: boolean;
  isSample: boolean;
  sortOrder: number;
  translations: ProjectTranslations;
  media: ProjectMedia[];
};

export type SiteSettings = {
  id: string;
  companyName: string;
  tagline: string;
  aboutText: string;
  services: string[];
  contactNumber: string | null;
  logoUrl: string | null;
  logoPath: string | null;
  logoBucket: string | null;
  translations: SettingsTranslations;
};

export type ProjectInput = {
  id?: string;
  slug: string;
  name: string;
  location: string;
  category: ProjectCategory;
  status: ProjectStatus;
  description: string;
  roomSizes: RoomSize[];
  coverImage?: string | null;
  coverMediaId?: string | null;
  published: boolean;
  sortOrder: number;
  translations: ProjectTranslations;
};

export type SettingsInput = {
  companyName: string;
  tagline: string;
  aboutText: string;
  services: string[];
  contactNumber: string | null;
  logoUrl?: string | null;
  translations: SettingsTranslations;
};

export function asJson(value: unknown): NonNullable<Json> {
  return value as NonNullable<Json>;
}

export function readRoomSizes(value: Json): RoomSize[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const record = item as Record<string, unknown>;
    return typeof record["name"] === "string" && typeof record["size"] === "string"
      ? [{ name: record["name"], size: record["size"] }]
      : [];
  });
}

export function readStringArray(value: Json): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
}

export function readTranslations(value: Json): ProjectTranslations {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as ProjectTranslations;
}

export function readSettingsTranslations(value: Json): SettingsTranslations {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return value as SettingsTranslations;
}
