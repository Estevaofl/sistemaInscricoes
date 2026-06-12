import { Link } from "@tanstack/react-router";
import { CalendarHeart } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4">
        <Link to="/" className="flex items-center gap-2 text-foreground">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand text-brand-foreground">
            <CalendarHeart className="h-5 w-5" />
          </span>
          <span className="text-base font-semibold tracking-tight">EventoFé</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <Link to="/" className="rounded-md px-3 py-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" activeOptions={{ exact: true }} activeProps={{ className: "rounded-md px-3 py-2 text-foreground font-medium bg-accent" }}>
            Eventos
          </Link>
          <Link to="/status" className="rounded-md px-3 py-2 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground" activeProps={{ className: "rounded-md px-3 py-2 text-foreground font-medium bg-accent" }}>
            Minha inscrição
          </Link>
          <Link to="/auth" className="ml-2 rounded-md border border-border px-3 py-2 text-foreground transition-colors hover:bg-accent">
            Admin
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border/60 bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} EventoFé · Plataforma de inscrições</p>
        <p>Conforme LGPD — seus dados são protegidos e usados apenas para o evento.</p>
      </div>
    </footer>
  );
}
