import { Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, Calendar, Users, LogOut, ShieldCheck, Menu, X } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

const nav = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/events", label: "Eventos", icon: Calendar },
  { to: "/admin/registrations", label: "Inscritos", icon: Users },
];

export function AdminShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [hasRole, setHasRole] = useState<boolean | null>(null);
  const [email, setEmail] = useState<string>("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) { navigate({ to: "/auth" }); return; }
      setEmail(user.email ?? "");
      const { data } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
      setHasRole((data ?? []).length > 0);
    })();
  }, [navigate]);

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (hasRole === false) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-muted/30 p-4">
        <div className="max-w-md rounded-xl border border-border bg-card p-8 text-center elevated-shadow">
          <ShieldCheck className="mx-auto h-10 w-10 text-warning" />
          <h1 className="mt-4 text-xl font-semibold">Acesso pendente</h1>
          <p className="mt-2 text-sm text-muted-foreground">Sua conta ({email}) ainda não possui permissão de administrador. Solicite ao administrador geral.</p>
          <Button onClick={handleSignOut} variant="outline" className="mt-6">Sair</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-muted/20">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 border-r border-border bg-card transition-transform lg:static lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link to="/admin" className="flex items-center gap-2 font-semibold">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-brand text-brand-foreground"><ShieldCheck className="h-4 w-4" /></span>
            EventoFé Admin
          </Link>
          <button className="lg:hidden" onClick={() => setMenuOpen(false)}><X className="h-5 w-5" /></button>
        </div>
        <nav className="p-3">
          {nav.map((n) => {
            const active = n.exact ? pathname === n.to : pathname.startsWith(n.to);
            return (
              <Link key={n.to} to={n.to} onClick={() => setMenuOpen(false)} className={`mt-1 flex items-center gap-3 rounded-md px-3 py-2 text-sm transition ${active ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}>
                <n.icon className="h-4 w-4" /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="absolute bottom-0 left-0 right-0 border-t border-border p-3">
          <div className="truncate px-2 py-2 text-xs text-muted-foreground">{email}</div>
          <Button variant="ghost" onClick={handleSignOut} className="w-full justify-start"><LogOut className="mr-2 h-4 w-4" /> Sair</Button>
        </div>
      </aside>
      {menuOpen && <div className="fixed inset-0 z-30 bg-foreground/40 lg:hidden" onClick={() => setMenuOpen(false)} />}
      <div className="flex flex-1 flex-col lg:pl-0">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-background px-4 lg:hidden">
          <button onClick={() => setMenuOpen(true)}><Menu className="h-5 w-5" /></button>
          <span className="font-semibold">Admin</span>
          <div className="w-5" />
        </header>
        <main className="flex-1 p-4 sm:p-8">{children}</main>
      </div>
    </div>
  );
}

export function AdminLayoutRoute() { return <AdminShell><Outlet /></AdminShell>; }
