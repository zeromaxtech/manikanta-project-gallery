import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "@/integrations/supabase/client";
import type { Database, Json } from "@/integrations/supabase/types";
import {
  readRoomSizes,
  readSettingsTranslations,
  readStringArray,
  readTranslations,
  type MediaType,
  type Project,
  type ProjectCategory,
  type ProjectMedia,
  type ProjectStatus,
  type SiteSettings,
} from "./types";

export type ProjectRow = Database["public"]["Tables"]["projects"]["Row"];
export type MediaRow = Database["public"]["Tables"]["project_media"]["Row"];
export type SettingsRow = Database["public"]["Tables"]["site_settings"]["Row"];
type Client = SupabaseClient<Database>;

async function signedUrl(client: Client, bucket: string, path: string): Promise<string | null> {
  const { data, error } = await client.storage.from(bucket).createSignedUrl(path, 60 * 60);
  if (error) {
    console.error("Unable to create a media link", error.message);
    return null;
  }
  return data.signedUrl;
}

async function mapMedia(client: Client, row: MediaRow): Promise<ProjectMedia> {
  const resolved = row.storage_path && row.bucket ? await signedUrl(client, row.bucket, row.storage_path) : null;
  return {
    id: row.id,
    projectId: row.project_id,
    mediaType: row.media_type as MediaType,
    url: resolved ?? row.url ?? "",
    storagePath: row.storage_path,
    bucket: row.bucket,
    label: row.label,
    sortOrder: row.sort_order,
  };
}

async function mapProject(client: Client, row: ProjectRow, mediaRows: MediaRow[]): Promise<Project> {
  const media = await Promise.all(
    mediaRows
      .filter((item) => item.project_id === row.id)
      .sort((a, b) => a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at))
      .map((item) => mapMedia(client, item)),
  );
  const cover = row.cover_media_id ? media.find((item) => item.id === row.cover_media_id && item.url) : undefined;
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    location: row.location,
    category: row.category as ProjectCategory,
    status: row.status as ProjectStatus,
    description: row.description,
    roomSizes: readRoomSizes(row.room_sizes),
    coverImage: cover?.url ?? row.cover_image,
    coverMediaId: row.cover_media_id,
    published: row.published,
    isSample: row.is_sample,
    sortOrder: row.sort_order,
    translations: readTranslations(row.translations),
    media,
  };
}

async function mediaForProjects(client: Client, projectIds: string[]): Promise<MediaRow[]> {
  if (projectIds.length === 0) return [];
  const { data, error } = await client
    .from("project_media")
    .select("*")
    .in("project_id", projectIds)
    .order("sort_order", { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function fetchProjects(client: Client, publishedOnly: boolean): Promise<Project[]> {
  const query = client
    .from("projects")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });
  const { data, error } = publishedOnly ? await query.eq("published", true) : await query;
  if (error) throw new Error(error.message);
  const rows = data ?? [];
  const mediaRows = await mediaForProjects(client, rows.map((row) => row.id));
  return Promise.all(rows.map((row) => mapProject(client, row, mediaRows)));
}

export async function fetchProjectBySlug(client: Client, slug: string, publishedOnly: boolean): Promise<Project | null> {
  const query = client.from("projects").select("*").eq("slug", slug);
  const { data, error } = publishedOnly ? await query.eq("published", true).maybeSingle() : await query.maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const mediaRows = await mediaForProjects(client, [data.id]);
  return mapProject(client, data, mediaRows);
}

export async function fetchSettings(client: Client): Promise<SiteSettings | null> {
  const { data, error } = await client.from("site_settings").select("*").eq("id", "site").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;
  const logoUrl = data.logo_path && data.logo_bucket ? await signedUrl(client, data.logo_bucket, data.logo_path) : data.logo_url;
  return {
    id: data.id,
    companyName: data.company_name,
    tagline: data.tagline,
    aboutText: data.about_text,
    services: readStringArray(data.services),
    contactNumber: data.contact_number,
    logoUrl,
    logoPath: data.logo_path,
    logoBucket: data.logo_bucket,
    translations: readSettingsTranslations(data.translations),
  };
}

export async function fetchPublicHome() {
  const [settings, projects] = await Promise.all([fetchSettings(supabase), fetchProjects(supabase, true)]);
  return { settings, projects };
}

export async function fetchPublicProjects() {
  return fetchProjects(supabase, true);
}

export async function fetchPublicProject(slug: string) {
  return fetchProjectBySlug(supabase, slug, true);
}

export async function fetchPublicSettings() {
  return fetchSettings(supabase);
}

export type { Json };
