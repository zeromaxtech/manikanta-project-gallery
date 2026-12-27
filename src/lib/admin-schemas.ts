import { z } from "zod";

const translationSchema = z.object({
  name: z.string().trim().max(160).optional(),
  location: z.string().trim().max(160).optional(),
  description: z.string().trim().max(4000).optional(),
});

export const projectTranslationsSchema = z.object({
  en: translationSchema.optional(),
  hi: translationSchema.optional(),
  te: translationSchema.optional(),
});

export const projectInputSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens"),
  name: z.string().trim().min(1).max(160),
  location: z.string().trim().min(1).max(160),
  category: z.enum(["apartments", "villas", "commercial"]),
  status: z.enum(["ongoing", "completed"]),
  description: z.string().trim().max(5000),
  roomSizes: z.array(z.object({ name: z.string().trim().min(1).max(100), size: z.string().trim().min(1).max(50) })).max(40),
  coverImage: z.string().max(1200).nullable().optional(),
  coverMediaId: z.string().uuid().nullable().optional(),
  published: z.boolean(),
  sortOrder: z.number().int().min(0).max(100000),
  translations: projectTranslationsSchema,
});

export const settingsTranslationsSchema = z.object({
  en: z.object({ tagline: z.string().trim().max(240).optional(), aboutText: z.string().trim().max(5000).optional(), services: z.array(z.string().trim().max(100)).max(10).optional() }).optional(),
  hi: z.object({ tagline: z.string().trim().max(240).optional(), aboutText: z.string().trim().max(5000).optional(), services: z.array(z.string().trim().max(100)).max(10).optional() }).optional(),
  te: z.object({ tagline: z.string().trim().max(240).optional(), aboutText: z.string().trim().max(5000).optional(), services: z.array(z.string().trim().max(100)).max(10).optional() }).optional(),
});

export const settingsInputSchema = z.object({
  companyName: z.string().trim().min(1).max(160),
  tagline: z.string().trim().min(1).max(240),
  aboutText: z.string().trim().max(5000),
  services: z.array(z.string().trim().min(1).max(100)).max(10),
  contactNumber: z.string().trim().max(30).regex(/^[0-9+()\s-]*$/, "Use digits and phone punctuation only").nullable(),
  logoUrl: z.string().max(1200).nullable().optional(),
  translations: settingsTranslationsSchema,
});

export const uploadKindSchema = z.enum(["image", "floor_plan", "model", "video", "logo"]);
export type UploadKind = z.infer<typeof uploadKindSchema>;
export type ProjectInput = z.infer<typeof projectInputSchema>;
export type SettingsInput = z.infer<typeof settingsInputSchema>;
