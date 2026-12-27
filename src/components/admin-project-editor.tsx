import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, Box, Check, FileImage, Plus, Trash2, Upload, Video } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { deleteMedia, deleteProject, saveProject, setCover, uploadMedia } from "@/lib/admin.functions";
import type { ProjectInput } from "@/lib/admin-schemas";
import { compressImage, slugify } from "@/lib/media";
import type { Language, Project, ProjectCategory, ProjectStatus, ProjectTranslations, RoomSize } from "@/lib/types";

type FormState = {
  id?: string;
  slug: string;
  name: string;
  location: string;
  category: ProjectCategory;
  status: ProjectStatus;
  description: string;
  roomSizes: RoomSize[];
  coverMediaId: string | null;
  published: boolean;
  sortOrder: number;
  translations: ProjectTranslations;
};

function toForm(project: Project | null): FormState {
  return {
    ...(project ? { id: project.id } : {}),
    slug: project?.slug ?? "",
    name: project?.name ?? "",
    location: project?.location ?? "",
    category: project?.category ?? "apartments",
    status: project?.status ?? "ongoing",
    description: project?.description ?? "",
    roomSizes: project?.roomSizes ?? [],
    coverMediaId: project?.coverMediaId ?? null,
    published: project?.published ?? false,
    sortOrder: project?.sortOrder ?? 0,
    translations: project?.translations ?? {},
  };
}

export function AdminProjectEditor({ project, onSaved, onDeleted }: { project: Project | null; onSaved: (id: string) => void; onDeleted: () => void }) {
  const queryClient = useQueryClient();
  const save = useServerFn(saveProject);
  const removeProject = useServerFn(deleteProject);
  const upload = useServerFn(uploadMedia);
  const removeMedia = useServerFn(deleteMedia);
  const chooseCover = useServerFn(setCover);
  const [form, setForm] = useState<FormState>(() => toForm(project));
  const [slugTouched, setSlugTouched] = useState(Boolean(project));
  const [uploadingKind, setUploadingKind] = useState<string | null>(null);

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["admin-projects"] });
    queryClient.invalidateQueries({ queryKey: ["public-projects"] });
    queryClient.invalidateQueries({ queryKey: ["public-home"] });
  };
  const saveMutation = useMutation({
    mutationFn: (input: ProjectInput) => save({ data: input }),
    onSuccess: (result) => {
      invalidate();
      toast.success(form.published ? "Project published" : "Draft saved");
      onSaved(result.id);
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not save project"),
  });
  const deleteMutation = useMutation({
    mutationFn: () => (project ? removeProject({ data: { id: project.id } }) : Promise.reject(new Error("No project selected"))),
    onSuccess: () => {
      invalidate();
      toast.success("Project deleted");
      onDeleted();
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not delete project"),
  });
  const uploadMutation = useMutation({
    mutationFn: (formData: FormData) => upload({ data: formData }),
    onSuccess: () => {
      invalidate();
      toast.success("Media uploaded");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not upload media"),
  });
  const coverMutation = useMutation({
    mutationFn: (mediaId: string) => (project ? chooseCover({ data: { projectId: project.id, mediaId } }) : Promise.reject(new Error("Save the project first"))),
    onSuccess: (_result, mediaId) => {
      setForm((current) => ({ ...current, coverMediaId: mediaId }));
      invalidate();
      toast.success("Cover image updated");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not update cover"),
  });
  const mediaDeleteMutation = useMutation({
    mutationFn: (id: string) => removeMedia({ data: { id } }),
    onSuccess: () => {
      invalidate();
      toast.success("Media deleted");
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not delete media"),
  });

  const updateTranslation = (language: Exclude<Language, "en">, field: "name" | "location" | "description", value: string) => {
    setForm((current) => ({ ...current, translations: { ...current.translations, [language]: { ...current.translations[language], [field]: value } } }));
  };
  const updateRoom = (index: number, field: keyof RoomSize, value: string) => {
    setForm((current) => ({ ...current, roomSizes: current.roomSizes.map((room, roomIndex) => roomIndex === index ? { ...room, [field]: value } : room) }));
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const payload: ProjectInput = {
      ...form,
      name: form.name.trim(),
      location: form.location.trim(),
      slug: form.slug.trim(),
      description: form.description.trim(),
      roomSizes: form.roomSizes.filter((room) => room.name.trim() && room.size.trim()),
    };
    saveMutation.mutate(payload);
  };
  const handleFiles = async (files: FileList | null, kind: "image" | "floor_plan" | "model" | "video") => {
    if (!project) {
      toast.error("Save the project before uploading media");
      return;
    }
    const selected = Array.from(files ?? []);
    if (!selected.length) return;
    setUploadingKind(kind);
    try {
      for (const original of selected) {
        const file = kind === "image" || kind === "floor_plan" ? await compressImage(original) : original;
        const formData = new FormData();
        formData.append("file", file);
        formData.append("kind", kind);
        formData.append("projectId", project.id);
        await uploadMutation.mutateAsync(formData);
      }
    } catch {
      // The mutation reports the useful error to the admin.
    } finally {
      setUploadingKind(null);
    }
  };

  const media = project?.media ?? [];
  const images = media.filter((item) => item.mediaType === "image" && item.url);
  const plans = media.filter((item) => item.mediaType === "floor_plan" && item.url);
  const otherMedia = media.filter((item) => (item.mediaType === "model" || item.mediaType === "video") && item.url);

  return (
    <form onSubmit={submit} className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-xs uppercase tracking-[0.2em] text-gold">{project ? "Edit project" : "New project"}</p><h2 className="mt-2 font-display text-3xl">{project?.name || "A new space"}</h2></div>
        {project ? <button type="button" onClick={() => { if (window.confirm(`Delete ${project.name}? This cannot be undone.`)) deleteMutation.mutate(); }} disabled={deleteMutation.isPending} className="inline-flex items-center gap-2 rounded-sm border border-destructive/60 px-3 py-2 text-xs text-destructive transition hover:bg-destructive/10"><Trash2 className="size-4" />Delete</button> : null}
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm">Name<input required maxLength={160} value={form.name} onChange={(event) => { const name = event.target.value; setForm((current) => ({ ...current, name, slug: slugTouched ? current.slug : slugify(name) })); }} className="mt-2 w-full rounded-sm border border-input bg-card px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label>
        <label className="block text-sm">URL slug<input required value={form.slug} onChange={(event) => { setSlugTouched(true); setForm((current) => ({ ...current, slug: slugify(event.target.value) })); }} className="mt-2 w-full rounded-sm border border-input bg-card px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label>
        <label className="block text-sm sm:col-span-2">Location<input required maxLength={160} value={form.location} onChange={(event) => setForm((current) => ({ ...current, location: event.target.value }))} className="mt-2 w-full rounded-sm border border-input bg-card px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <fieldset><legend className="text-sm">Category</legend><div className="mt-2 flex flex-wrap gap-2">{(["apartments", "villas", "commercial"] as const).map((category) => <button key={category} type="button" aria-pressed={form.category === category} onClick={() => setForm((current) => ({ ...current, category }))} className={`rounded-full px-3 py-2 text-xs capitalize ${form.category === category ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"}`}>{category === "villas" ? "Independent houses" : category}</button>)}</div></fieldset>
        <fieldset><legend className="text-sm">Status</legend><div className="mt-2 flex flex-wrap gap-2">{(["ongoing", "completed"] as const).map((status) => <button key={status} type="button" aria-pressed={form.status === status} onClick={() => setForm((current) => ({ ...current, status }))} className={`rounded-full px-3 py-2 text-xs capitalize ${form.status === status ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"}`}>{status}</button>)}</div></fieldset>
      </div>
      <label className="block text-sm">Description<textarea rows={6} maxLength={5000} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} className="mt-2 w-full resize-y rounded-sm border border-input bg-card px-3 py-3 leading-7 text-foreground outline-hidden focus:border-gold" /></label>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm">Sort order<input type="number" min={0} max={100000} value={form.sortOrder} onChange={(event) => setForm((current) => ({ ...current, sortOrder: Number(event.target.value) || 0 }))} className="mt-2 w-full rounded-sm border border-input bg-card px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label>
        <label className="flex items-center gap-3 self-end rounded-sm border border-border bg-card px-4 py-3 text-sm"><input type="checkbox" checked={form.published} onChange={(event) => setForm((current) => ({ ...current, published: event.target.checked }))} className="size-4 accent-[var(--primary)]" />{form.published ? "Published — visible to visitors" : "Draft — hidden from visitors"}</label>
      </div>

      <div className="rounded-sm border border-border bg-card p-5">
        <div className="flex items-center justify-between gap-4"><div><p className="text-sm font-medium">Room sizes</p><p className="mt-1 text-xs text-muted-foreground">Use feet, for example 14 ft × 12 ft.</p></div><button type="button" onClick={() => setForm((current) => ({ ...current, roomSizes: [...current.roomSizes, { name: "", size: "" }] }))} className="inline-flex items-center gap-1 rounded-sm border border-border px-3 py-2 text-xs text-gold"><Plus className="size-4" />Add room</button></div>
        <div className="mt-5 space-y-3">{form.roomSizes.map((room, index) => <div key={index} className="grid grid-cols-[1fr_1fr_auto] gap-2"><input aria-label={`Room ${index + 1} name`} placeholder="Living room" value={room.name} onChange={(event) => updateRoom(index, "name", event.target.value)} className="min-w-0 rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground outline-hidden focus:border-gold" /><input aria-label={`Room ${index + 1} size`} placeholder="14 ft × 12 ft" value={room.size} onChange={(event) => updateRoom(index, "size", event.target.value)} className="min-w-0 rounded-sm border border-input bg-background px-3 py-2 text-sm text-foreground outline-hidden focus:border-gold" /><button type="button" aria-label={`Remove room ${index + 1}`} onClick={() => setForm((current) => ({ ...current, roomSizes: current.roomSizes.filter((_room, roomIndex) => roomIndex !== index) }))} className="grid size-9 place-items-center text-muted-foreground hover:text-destructive"><Trash2 className="size-4" /></button></div>)}</div>
      </div>

      <details className="rounded-sm border border-border bg-card p-5"><summary className="cursor-pointer text-sm font-medium">Project translations</summary><div className="mt-6 grid gap-6 md:grid-cols-2">{(["hi", "te"] as const).map((language) => <div key={language} className="space-y-4"><p className="text-xs uppercase tracking-[0.2em] text-gold">{language === "hi" ? "Hindi" : "Telugu"}</p><label className="block text-sm">Name<input value={form.translations[language]?.name ?? ""} onChange={(event) => updateTranslation(language, "name", event.target.value)} className="mt-2 w-full rounded-sm border border-input bg-background px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label><label className="block text-sm">Location<input value={form.translations[language]?.location ?? ""} onChange={(event) => updateTranslation(language, "location", event.target.value)} className="mt-2 w-full rounded-sm border border-input bg-background px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label><label className="block text-sm">Description<textarea rows={4} value={form.translations[language]?.description ?? ""} onChange={(event) => updateTranslation(language, "description", event.target.value)} className="mt-2 w-full resize-y rounded-sm border border-input bg-background px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label></div>)}</div></details>

      <div className="rounded-sm border border-border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-sm font-medium">Project media</p><p className="mt-1 text-xs text-muted-foreground">Images are compressed before upload. Maximum 8 MB per image; 100 MB per 3D or video file.</p></div>{!project ? <span className="text-xs text-gold">Save first to upload</span> : null}</div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <UploadButton label="Photos" icon={<FileImage className="size-4" />} disabled={!project || uploadingKind !== null} multiple accept="image/jpeg,image/png,image/webp,image/avif" onFiles={(files) => { void handleFiles(files, "image"); }} />
          <UploadButton label="Floor plans" icon={<Upload className="size-4" />} disabled={!project || uploadingKind !== null} multiple accept="image/jpeg,image/png,image/webp,image/avif" onFiles={(files) => { void handleFiles(files, "floor_plan"); }} />
          <UploadButton label="3D model" icon={<Box className="size-4" />} disabled={!project || uploadingKind !== null} accept=".glb,.gltf" onFiles={(files) => { void handleFiles(files, "model"); }} />
          <UploadButton label="Video" icon={<Video className="size-4" />} disabled={!project || uploadingKind !== null} accept="video/mp4,video/webm,video/quicktime" onFiles={(files) => { void handleFiles(files, "video"); }} />
        </div>
        {uploadingKind ? <p className="mt-4 text-xs text-gold">Uploading {uploadingKind.replace("_", " ")}…</p> : null}
        {images.length ? <div className="mt-6"><p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Photos · choose a cover</p><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{images.map((item) => <div key={item.id} className={`group relative overflow-hidden rounded-sm border ${form.coverMediaId === item.id ? "border-gold" : "border-border"}`}><img src={item.url} alt={item.label || "Project"} loading="lazy" className="aspect-square w-full object-cover" /><div className="absolute inset-x-1 bottom-1 flex gap-1"><button type="button" onClick={() => coverMutation.mutate(item.id)} className="flex-1 rounded-sm bg-background/90 px-2 py-1.5 text-[10px] text-gold">{form.coverMediaId === item.id ? <Check className="mx-auto size-3" /> : "Cover"}</button><button type="button" aria-label={`Delete ${item.label || "photo"}`} onClick={() => { if (window.confirm("Delete this image?")) mediaDeleteMutation.mutate(item.id); }} className="rounded-sm bg-background/90 px-2 py-1.5 text-destructive"><Trash2 className="size-3" /></button></div></div>)}</div></div> : null}
        {plans.length ? <div className="mt-6"><p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">Floor plans</p><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">{plans.map((item) => <div key={item.id} className="relative overflow-hidden rounded-sm border border-border"><img src={item.url} alt={item.label || "Floor plan"} loading="lazy" className="aspect-square w-full object-cover" /><button type="button" aria-label={`Delete ${item.label || "floor plan"}`} onClick={() => { if (window.confirm("Delete this floor plan?")) mediaDeleteMutation.mutate(item.id); }} className="absolute right-1 top-1 rounded-sm bg-background/90 p-2 text-destructive"><Trash2 className="size-3" /></button></div>)}</div></div> : null}
        {otherMedia.length ? <div className="mt-6 space-y-2">{otherMedia.map((item) => <div key={item.id} className="flex items-center justify-between gap-3 rounded-sm border border-border px-3 py-3 text-sm"><span className="flex min-w-0 items-center gap-2 truncate">{item.mediaType === "model" ? <Box className="size-4 shrink-0 text-gold" /> : <Video className="size-4 shrink-0 text-gold" />}<span className="truncate">{item.label || item.mediaType}</span></span><span className="flex shrink-0 items-center gap-3"><a href={item.url} target="_blank" rel="noreferrer" className="text-gold" aria-label={`Open ${item.label || item.mediaType}`}><ArrowUpRight className="size-4" /></a><button type="button" aria-label={`Delete ${item.label || item.mediaType}`} onClick={() => { if (window.confirm("Delete this file?")) mediaDeleteMutation.mutate(item.id); }} className="text-destructive"><Trash2 className="size-4" /></button></span></div>)}</div> : null}
      </div>
      <button type="submit" disabled={saveMutation.isPending} className="inline-flex min-h-12 items-center rounded-sm bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-gold/85 disabled:opacity-50">{saveMutation.isPending ? "Saving…" : form.published ? "Save and publish" : "Save draft"}</button>
    </form>
  );
}

function UploadButton({ label, icon, onFiles, disabled, multiple = false, accept }: { label: string; icon: ReactNode; onFiles: (files: FileList | null) => void; disabled: boolean; multiple?: boolean; accept: string }) {
  return <label className={`flex cursor-pointer items-center justify-center gap-2 rounded-sm border border-dashed border-border px-3 py-4 text-xs transition hover:border-gold hover:text-gold ${disabled ? "cursor-not-allowed opacity-40" : "text-muted-foreground"}`}><span className="text-gold">{icon}</span>{label}<input type="file" className="sr-only" disabled={disabled} multiple={multiple} accept={accept} onChange={(event) => { onFiles(event.target.files); event.currentTarget.value = ""; }} /></label>;
}
