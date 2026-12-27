import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowUpRight, LayoutGrid, LogOut, Settings, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { toast } from "sonner";

import { AdminProjectEditor } from "@/components/admin-project-editor";
import { AdminSettings } from "@/components/admin-settings";
import { supabase } from "@/integrations/supabase/client";
import { claimAdmin, getAdminProjects, getAdminSettings, getAdminState } from "@/lib/admin.functions";
import { defaultSettings } from "@/lib/content";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
  head: () => ({
    meta: [
      { title: "Admin — Manikanta Developers" },
      { name: "description", content: "Secure project and company settings administration." },
      { name: "robots", content: "noindex,nofollow" },
      { property: "og:title", content: "Admin — Manikanta Developers" },
      { property: "og:description", content: "Secure project administration." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function AdminPage() {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loginPending, setLoginPending] = useState(false);
  const claim = useServerFn(claimAdmin);

  useEffect(() => {
    let mounted = true;
    void supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      if (data.session) {
        const { data: userData, error } = await supabase.auth.getUser();
        if (!mounted) return;
        setSession(error || !userData.user ? null : data.session);
      } else {
        setSession(null);
      }
      setAuthLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setAuthLoading(false);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const claimMutation = useMutation({
    mutationFn: () => claim(),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-state"] });
    },
    onError: (error) => toast.error(error instanceof Error ? error.message : "Could not set up admin access"),
  });

  const adminStateQuery = useQuery({
    queryKey: ["admin-state", session?.user.id],
    queryFn: () => getAdminState(),
    enabled: Boolean(session),
    retry: false,
  });
  const isAdmin = adminStateQuery.data?.isAdmin === true;

  const handleLogin = async (email: string, password: string) => {
    setLoginPending(true);
    setAuthError(null);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      const { error: userError } = await supabase.auth.getUser();
      if (userError) throw userError;
      await claimMutation.mutateAsync();
      await queryClient.invalidateQueries({ queryKey: ["admin-state"] });
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : "Could not sign in");
    } finally {
      setLoginPending(false);
    }
  };

  const signOut = async () => {
    await supabase.auth.signOut();
    queryClient.clear();
    setSession(null);
  };

  if (authLoading) return <AdminFrame><LoadingState label="Checking your session…" /></AdminFrame>;
  if (!session) return <AdminLogin onLogin={handleLogin} pending={loginPending} error={authError} />;
  if (adminStateQuery.isLoading) return <AdminFrame><LoadingState label="Checking admin access…" /></AdminFrame>;
  if (adminStateQuery.isError) return <AdminFrame><ErrorState message="We could not verify admin access. Please try again." onRetry={() => void adminStateQuery.refetch()} /></AdminFrame>;
  if (!isAdmin) {
    return <AdminFrame><div className="mx-auto max-w-md text-center"><ShieldCheck className="mx-auto size-10 text-gold" /><h1 className="mt-5 font-display text-4xl">Admin access required</h1><p className="mt-4 text-sm leading-7 text-muted-foreground">This account is not assigned to the admin role. If this is the first account for the site, you can claim the single admin role now.</p><button type="button" onClick={() => claimMutation.mutate()} disabled={claimMutation.isPending} className="mt-7 inline-flex min-h-12 items-center rounded-sm bg-primary px-6 text-sm font-semibold text-primary-foreground disabled:opacity-50">{claimMutation.isPending ? "Setting up…" : "Set up admin access"}</button><div className="mt-6 flex justify-center gap-5 text-xs text-muted-foreground"><button type="button" onClick={() => void signOut()} className="hover:text-gold">Sign out</button><Link to="/" className="hover:text-gold">Back to site</Link></div></div></AdminFrame>;
  }

  return <AdminDashboard onSignOut={() => void signOut()} />;
}

function AdminLogin({ onLogin, pending, error }: { onLogin: (email: string, password: string) => Promise<void>; pending: boolean; error: string | null }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void onLogin(email, password);
  };
  return (
    <AdminFrame>
      <div className="mx-auto w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-muted-foreground hover:text-gold"><ArrowLeft className="size-4" />Back to site</Link>
        <div className="mt-12 rounded-sm border border-border bg-card p-6 sm:p-9">
          <p className="text-xs uppercase tracking-[0.25em] text-gold">Private workspace</p>
          <h1 className="mt-4 font-display text-4xl">Welcome back.</h1>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">Sign in with the admin email and password. There is no public sign-up.</p>
          <form onSubmit={submit} className="mt-8 space-y-5">
            <label className="block text-sm">Email<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 w-full rounded-sm border border-input bg-background px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label>
            <label className="block text-sm">Password<input type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 w-full rounded-sm border border-input bg-background px-3 py-3 text-foreground outline-hidden focus:border-gold" /></label>
            {error ? <p role="alert" className="rounded-sm border border-destructive/50 bg-destructive/10 px-3 py-3 text-sm text-destructive">{error}</p> : null}
            <button type="submit" disabled={pending} className="inline-flex min-h-12 w-full items-center justify-center rounded-sm bg-primary px-6 text-sm font-semibold text-primary-foreground transition hover:bg-gold/85 disabled:opacity-50">{pending ? "Signing in…" : "Sign in"}</button>
          </form>
        </div>
      </div>
    </AdminFrame>
  );
}

function AdminDashboard({ onSignOut }: { onSignOut: () => void }) {
  const [activeTab, setActiveTab] = useState<"projects" | "settings">("projects");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const projectsQuery = useQuery({ queryKey: ["admin-projects"], queryFn: () => getAdminProjects(), retry: false });
  const settingsQuery = useQuery({ queryKey: ["admin-settings"], queryFn: () => getAdminSettings(), retry: false });
  const selectedProject = creating ? null : projectsQuery.data?.find((project) => project.id === selectedId) ?? null;

  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border/60 bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-8 lg:px-12">
          <Link to="/" className="flex items-center gap-3"><span className="grid size-9 place-items-center border border-gold/70 font-display text-lg text-gold">MD</span><span className="text-xs font-semibold uppercase tracking-[0.18em]">Manikanta Developers <span className="text-muted-foreground">/ Admin</span></span></Link>
          <div className="flex items-center gap-4"><Link to="/" className="hidden items-center gap-2 text-xs text-muted-foreground hover:text-gold sm:inline-flex">View site<ArrowUpRight className="size-3.5" /></Link><button type="button" onClick={onSignOut} className="inline-flex items-center gap-2 text-xs text-muted-foreground hover:text-gold"><LogOut className="size-4" />Sign out</button></div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:px-12">
        <div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs uppercase tracking-[0.25em] text-gold">Workspace</p><h1 className="mt-3 font-display text-4xl sm:text-5xl">Your portfolio, in one place.</h1></div><div className="flex rounded-sm border border-border bg-card p-1"><button type="button" onClick={() => setActiveTab("projects")} className={`inline-flex items-center gap-2 rounded-sm px-4 py-2 text-xs ${activeTab === "projects" ? "bg-secondary text-gold" : "text-muted-foreground"}`}><LayoutGrid className="size-4" />Projects</button><button type="button" onClick={() => setActiveTab("settings")} className={`inline-flex items-center gap-2 rounded-sm px-4 py-2 text-xs ${activeTab === "settings" ? "bg-secondary text-gold" : "text-muted-foreground"}`}><Settings className="size-4" />Settings</button></div></div>
        {activeTab === "settings" ? <section className="mt-12">{settingsQuery.isLoading ? <LoadingState label="Loading settings…" /> : settingsQuery.isError ? <ErrorState message="Settings could not load." onRetry={() => void settingsQuery.refetch()} /> : <AdminSettings settings={settingsQuery.data ?? defaultSettings} />}</section> : <section className="mt-12 grid gap-10 lg:grid-cols-[280px_1fr]"><div><div className="flex items-center justify-between gap-3"><h2 className="text-xs uppercase tracking-[0.2em] text-gold">Projects</h2><button type="button" onClick={() => { setCreating(true); setSelectedId(null); }} className="rounded-sm border border-gold/60 px-3 py-2 text-xs text-gold hover:bg-gold/10">+ New</button></div><div className="mt-4 space-y-2">{projectsQuery.isLoading ? <LoadingState label="Loading projects…" /> : projectsQuery.isError ? <ErrorState message="Projects could not load." onRetry={() => void projectsQuery.refetch()} /> : projectsQuery.data?.length ? projectsQuery.data.map((project) => <button key={project.id} type="button" onClick={() => { setCreating(false); setSelectedId(project.id); }} className={`w-full rounded-sm border px-4 py-4 text-left transition ${selectedId === project.id && !creating ? "border-gold bg-card" : "border-border bg-card/50 hover:border-gold/60"}`}><span className="block truncate text-sm font-medium">{project.name}</span><span className="mt-2 flex flex-wrap gap-2 text-[10px] uppercase tracking-[0.12em]"><span className="text-gold">{project.category === "villas" ? "Independent houses" : project.category}</span><span className={project.published ? "text-foreground" : "text-muted-foreground"}>{project.published ? "Published" : "Draft"}</span></span></button>) : <p className="rounded-sm border border-dashed border-border p-5 text-sm text-muted-foreground">No projects yet. Create your first one.</p>}</div></div><div className="min-w-0">{creating || selectedProject ? <AdminProjectEditor key={creating ? "new" : selectedProject?.id} project={selectedProject} onSaved={(id) => { setCreating(false); setSelectedId(id); }} onDeleted={() => { setCreating(false); setSelectedId(null); }} /> : <div className="grid min-h-72 place-items-center rounded-sm border border-dashed border-border bg-card/40 p-8 text-center"><div><LayoutGrid className="mx-auto size-8 text-gold" /><p className="mt-4 text-sm text-muted-foreground">Select a project to edit, or create a new one.</p></div></div>}</div></section>}
      </main>
    </div>
  );
}

function AdminFrame({ children }: { children: ReactNode }) {
  return <main className="flex min-h-screen items-center justify-center bg-background px-5 py-12 text-foreground sm:px-8"><div className="w-full max-w-5xl">{children}</div></main>;
}

function LoadingState({ label }: { label: string }) {
  return <div className="flex min-h-40 items-center justify-center text-sm text-muted-foreground" role="status">{label}</div>;
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <div className="rounded-sm border border-destructive/50 bg-destructive/10 p-5 text-center"><p role="alert" className="text-sm text-destructive">{message}</p><button type="button" onClick={onRetry} className="mt-4 rounded-sm border border-border px-4 py-2 text-xs text-foreground">Try again</button></div>;
}
