import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import { asJson } from "./types";
import { fetchProjects, fetchSettings } from "./content.server";
import type { ProjectInput, SettingsInput, UploadKind } from "./admin-schemas";

type Client = SupabaseClient<Database>;
type UploadInput = { file: File; kind: UploadKind; projectId?: string | undefined; label?: string | undefined };

const imageTypes: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  avif: "image/avif",
};
const modelTypes: Record<string, string> = {
  glb: "model/gltf-binary",
  gltf: "model/gltf+json",
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
};

export async function assertAdmin(client: Client, userId: string) {
  const { data, error } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || data !== true) throw new Error("Admin access required");
}

export async function getAdminStateRecord(client: Client, userId: string) {
  const { data, error } = await client.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error) throw new Error(error.message);
  return { isAdmin: data === true };
}

export async function claimAdminRecord(client: Client) {
  const { data, error } = await client.rpc("claim_admin");
  if (error) throw new Error(error.message);
  return { isAdmin: data === true };
}

export async function getAdminProjectsRecord(client: Client, userId: string) {
  await assertAdmin(client, userId);
  return fetchProjects(client, false);
}

export async function getAdminSettingsRecord(client: Client, userId: string) {
  await assertAdmin(client, userId);
  return fetchSettings(client);
}

export async function saveProjectRecord(client: Client, userId: string, input: ProjectInput) {
  await assertAdmin(client, userId);
  const base = {
    slug: input.slug,
    name: input.name,
    location: input.location,
    category: input.category,
    status: input.status,
    description: input.description,
    room_sizes: asJson(input.roomSizes),
    published: input.published,
    sort_order: input.sortOrder,
    translations: asJson(input.translations),
  };
  if (input.id) {
    const update: Database["public"]["Tables"]["projects"]["Update"] = { ...base };
    if (input.coverImage !== undefined) update.cover_image = input.coverImage;
    if (input.coverMediaId !== undefined) update.cover_media_id = input.coverMediaId;
    const { data, error } = await client.from("projects").update(update).eq("id", input.id).select("id").single();
    if (error) throw new Error(error.message);
    return data;
  }
  const insert: Database["public"]["Tables"]["projects"]["Insert"] = {
    ...base,
    cover_image: input.coverImage ?? null,
    cover_media_id: input.coverMediaId ?? null,
    is_sample: false,
  };
  const { data, error } = await client.from("projects").insert(insert).select("id").single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteProjectRecord(client: Client, userId: string, id: string) {
  await assertAdmin(client, userId);
  const { data: media, error: mediaError } = await client
    .from("project_media")
    .select("bucket,storage_path")
    .eq("project_id", id);
  if (mediaError) throw new Error(mediaError.message);
  const { error } = await client.from("projects").delete().eq("id", id);
  if (error) throw new Error(error.message);
  const paths = new Map<string, string[]>();
  for (const item of media ?? []) {
    if (!item.bucket || !item.storage_path || !["project-images", "project-models"].includes(item.bucket)) continue;
    paths.set(item.bucket, [...(paths.get(item.bucket) ?? []), item.storage_path]);
  }
  for (const [bucket, files] of paths) {
    const { error: removeError } = await client.storage.from(bucket).remove(files);
    if (removeError) console.error("Project deleted but some files could not be removed", removeError.message);
  }
  return { id };
}

export async function deleteMediaRecord(client: Client, userId: string, id: string) {
  await assertAdmin(client, userId);
  const { data, error: readError } = await client.from("project_media").select("id,bucket,storage_path").eq("id", id).maybeSingle();
  if (readError) throw new Error(readError.message);
  if (!data) return { id };
  const { error } = await client.from("project_media").delete().eq("id", id);
  if (error) throw new Error(error.message);
  if (data.bucket && data.storage_path && ["project-images", "project-models"].includes(data.bucket)) {
    const { error: removeError } = await client.storage.from(data.bucket).remove([data.storage_path]);
    if (removeError) console.error("Media deleted but its file could not be removed", removeError.message);
  }
  return { id };
}

export async function setCoverRecord(client: Client, userId: string, projectId: string, mediaId: string | null) {
  await assertAdmin(client, userId);
  if (mediaId) {
    const { data, error } = await client
      .from("project_media")
      .select("id")
      .eq("id", mediaId)
      .eq("project_id", projectId)
      .eq("media_type", "image")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!data) throw new Error("Choose an image from this project");
  }
  const { error } = await client.from("projects").update({ cover_media_id: mediaId }).eq("id", projectId);
  if (error) throw new Error(error.message);
  return { projectId, mediaId };
}

export async function saveSettingsRecord(client: Client, userId: string, input: SettingsInput) {
  await assertAdmin(client, userId);
  const values: Database["public"]["Tables"]["site_settings"]["Update"] = {
    company_name: input.companyName,
    tagline: input.tagline,
    about_text: input.aboutText,
    services: asJson(input.services),
    contact_number: input.contactNumber || null,
    translations: asJson(input.translations),
  };
  if (input.logoUrl !== undefined) values.logo_url = input.logoUrl;
  const { error } = await client.from("site_settings").upsert({ id: "site", ...values }, { onConflict: "id" });
  if (error) throw new Error(error.message);
  return { ok: true };
}

export async function uploadMediaRecord(client: Client, userId: string, input: UploadInput) {
  await assertAdmin(client, userId);
  const { file, kind } = input;
  const extension = file.name.toLowerCase().split(".").pop() ?? "";
  const isImage = kind === "image" || kind === "floor_plan" || kind === "logo";
  const mime = isImage ? imageTypes[extension] : modelTypes[extension];
  const allowed = isImage ? Object.keys(imageTypes) : Object.keys(modelTypes);
  if (!mime || !allowed.includes(extension)) throw new Error("This file type is not supported");
  if ((kind === "model" && !["glb", "gltf"].includes(extension)) || (kind === "video" && !["mp4", "webm", "mov"].includes(extension))) {
    throw new Error("Choose a file that matches the selected upload type");
  }
  const maxBytes = kind === "logo" ? 5 * 1024 * 1024 : isImage ? 8 * 1024 * 1024 : 100 * 1024 * 1024;
  if (file.size === 0 || file.size > maxBytes) throw new Error(`File must be smaller than ${Math.round(maxBytes / 1024 / 1024)} MB`);
  if (file.type && file.type !== mime && !(extension === "glb" && file.type === "application/octet-stream")) {
    throw new Error("The file type does not match its extension");
  }
  if (kind !== "logo" && !input.projectId) throw new Error("Save the project before uploading media");
  const bucket = isImage ? "project-images" : "project-models";
  const path = kind === "logo"
    ? `site/${crypto.randomUUID()}.${extension}`
    : `projects/${input.projectId}/${kind}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await client.storage.from(bucket).upload(path, file, { contentType: mime, upsert: false });
  if (uploadError) throw new Error(uploadError.message);
  if (kind === "logo") {
    const { error } = await client.from("site_settings").update({ logo_path: path, logo_bucket: bucket, logo_url: null }).eq("id", "site");
    if (error) throw new Error(error.message);
  } else {
    const { error } = await client.from("project_media").insert({
      project_id: input.projectId!,
      media_type: kind,
      storage_path: path,
      bucket,
      label: input.label ?? file.name,
      sort_order: 0,
    });
    if (error) {
      await client.storage.from(bucket).remove([path]);
      throw new Error(error.message);
    }
  }
  const { data: signed, error: signError } = await client.storage.from(bucket).createSignedUrl(path, 60 * 60);
  if (signError) throw new Error(signError.message);
  return { url: signed.signedUrl, path, bucket, kind };
}
