import { queryOptions } from "@tanstack/react-query";

import { getPublicHome, getPublicProject, getPublicProjects, getPublicSettings } from "./content.functions";

export const publicHomeQuery = () =>
  queryOptions({ queryKey: ["public-home"], queryFn: () => { console.log("public home query"); return getPublicHome(); }, staleTime: 60_000 });

export const publicProjectsQuery = () =>
  queryOptions({ queryKey: ["public-projects"], queryFn: () => getPublicProjects(), staleTime: 60_000 });

export const publicProjectQuery = (slug: string) =>
  queryOptions({ queryKey: ["public-project", slug], queryFn: () => getPublicProject({ data: { slug } }), staleTime: 60_000 });

export const publicSettingsQuery = () =>
  queryOptions({ queryKey: ["public-settings"], queryFn: () => getPublicSettings(), staleTime: 60_000 });
