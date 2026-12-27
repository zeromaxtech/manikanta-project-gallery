import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import {
  fetchPublicHome,
  fetchPublicProject,
  fetchPublicProjects,
  fetchPublicSettings,
} from "./content.server";

export const getPublicHome = createServerFn({ method: "GET" }).handler(async () => fetchPublicHome());

export const getPublicProjects = createServerFn({ method: "GET" }).handler(async () => fetchPublicProjects());

export const getPublicProject = createServerFn({ method: "GET" })
  .inputValidator((data) => z.object({ slug: z.string().trim().min(1).max(200) }).parse(data))
  .handler(async ({ data }) => fetchPublicProject(data.slug));

export const getPublicSettings = createServerFn({ method: "GET" }).handler(async () => fetchPublicSettings());
