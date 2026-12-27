import type { ErrorComponentProps } from "@tanstack/react-router";

export function RouteError({ error }: ErrorComponentProps) {
  console.error(error);
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="max-w-md text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-gold">Manikanta Developers</p>
        <h1 className="mt-4 font-display text-4xl">This page could not load.</h1>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">Please refresh the page or try again in a moment.</p>
      </div>
    </main>
  );
}
