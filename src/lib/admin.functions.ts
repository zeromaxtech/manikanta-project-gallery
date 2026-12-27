import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  claimAdminRecord,
  deleteMediaRecord,
  deleteProjectRecord,
  getAdminProjectsRecord,
  getAdminSettingsRecord,
  getAdminStateRecord,
  saveProjectRecord,
  saveSettingsRecord,
  setCoverRecord,
  uploadMediaRecord,
} from "./admin.server";
import { projectInputSchema, settingsInputSchema, uploadKindSchema } from "./admin-schemas";

export const getAdminState = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => getAdminStateRecord(context.supabase, context.userId));

export const claimAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => claimAdminRecord(context.supabase));

export const getAdminProjects = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => getAdminProjectsRecord(context.supabase, context.userId));

export const getAdminSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => getAdminSettingsRecord(context.supabase, context.userId));

export const saveProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => projectInputSchema.parse(data))
  .handler(async ({ context, data }) => saveProjectRecord(context.supabase, context.userId, data));

export const deleteProject = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => deleteProjectRecord(context.supabase, context.userId, data.id));

export const deleteMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ context, data }) => deleteMediaRecord(context.supabase, context.userId, data.id));

export const setCover = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => z.object({ projectId: z.string().uuid(), mediaId: z.string().uuid().nullable() }).parse(data))
  .handler(async ({ context, data }) => setCoverRecord(context.supabase, context.userId, data.projectId, data.mediaId));

export const saveSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => settingsInputSchema.parse(data))
  .handler(async ({ context, data }) => saveSettingsRecord(context.supabase, context.userId, data));

export const uploadMedia = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => {
    if (!(data instanceof FormData)) throw new Error("Upload data is required");
    const file = data.get("file");
    if (typeof File === "undefined" || !(file instanceof File)) throw new Error("Choose a file to upload");
    const projectId = data.get("projectId");
    const label = data.get("label");
    return {
      file,
      kind: uploadKindSchema.parse(data.get("kind")),
      projectId: projectId ? z.string().uuid().parse(projectId) : undefined,
      label: label ? z.string().trim().max(120).parse(label) : undefined,
    };
  })
  .handler(async ({ context, data }) => uploadMediaRecord(context.supabase, context.userId, data));
