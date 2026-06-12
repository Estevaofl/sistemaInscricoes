import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Users, Calendar, CheckCircle2, Download, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: Dashboard,
});

function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: async () => {
      const [{ data: events }, { data: regs }, { data: workshops }] = await Promise.all([
        supabase.from("events").select("id,name,starts_at,is_active").order("starts_at", { ascending: false }),
        supabase.from("registrations").select("id,payment_status,registration_status,event_id,amount,created_at,full_name,email"),
        supabase.from("workshops").select("id,title,capacity,event_id"),
      ]);
      const counts = await Promise.all(
        (workshops ?? []).map(async (w) => {
          const { data: c } = await supabase.rpc("workshop_confirmed_count", { _workshop_id: w.id });
          return { ...w, confirmed: (c as number) ?? 0 };
        })
      );
      return { events: events ?? [], regs: regs ?? [], workshops: counts };
    },
  });

  function exportCSV() {
    if (!data) return;
    const rows = [
      ["Nome", "E-mail", "Status inscrição", "Status pagamento", "Valor", "Inscrito em"],
      ...data.regs.map((r) => [r.full_name, r.email, r.registration_status, r.payment_status, String(r.amount), new Date(r.created_at).toLocaleString("pt-BR")]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `inscritos-${new Date().toISOString().slice(0,10)}.csv`;
    a.click(); URL.revokeObjectURL(url);
    toast.success("Lista exportada com sucesso.");
  }

  if (isLoading || !data) return <div className="h-32 animate-pulse rounded-xl bg-muted" />;

  const totalRegs = data.regs.length;
  const confirmed = data.regs.filter((r) => r.payment_status === "approved").length;
  const pending = data.regs.filter((r) => r.payment_status === "pending").length;
  const revenue = data.regs.filter((r) => r.payment_status === "approved").reduce((s, r) => s + Number(r.amount), 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Visão geral de inscrições e oficinas.</p>
        </div>
        <Button onClick={exportCSV} variant="outline"><Download className="mr-2 h-4 w-4" /> Exportar CSV</Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat icon={Users} label="Total de inscritos" value={totalRegs.toString()} />
        <Stat icon={CheckCircle2} label="Pagamentos aprovados" value={confirmed.toString()} accent="success" />
        <Stat icon={Calendar} label="Aguardando pagamento" value={pending.toString()} accent="warning" />
        <Stat icon={Users} label="Receita confirmada" value={new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(revenue)} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Vagas por oficina" action={<Link to="/admin/events" className="text-sm text-primary inline-flex items-center gap-1">Gerenciar <ArrowRight className="h-3.5 w-3.5" /></Link>}>
          {data.workshops.length === 0 ? <Empty>Nenhuma oficina cadastrada.</Empty> : (
            <ul className="divide-y divide-border">
              {data.workshops.map((w) => {
                const pct = Math.min(100, ((w.confirmed ?? 0) / w.capacity) * 100);
                const full = (w.confirmed ?? 0) >= w.capacity;
                return (
                  <li key={w.id} className="py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="truncate font-medium">{w.title}</span>
                      <span className={`text-sm font-medium ${full ? "text-destructive" : "text-muted-foreground"}`}>{w.confirmed ?? 0} / {w.capacity}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"><div className={`h-full ${full ? "bg-destructive" : "bg-primary"}`} style={{ width: `${pct}%` }} /></div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card title="Eventos" action={<Link to="/admin/events" className="text-sm text-primary inline-flex items-center gap-1">Gerenciar <ArrowRight className="h-3.5 w-3.5" /></Link>}>
          {data.events.length === 0 ? <Empty>Nenhum evento cadastrado.</Empty> : (
            <ul className="divide-y divide-border">
              {data.events.slice(0, 6).map((e) => (
                <li key={e.id} className="flex items-center justify-between py-3">
                  <div className="min-w-0">
                    <div className="truncate font-medium">{e.name}</div>
                    <div className="text-xs text-muted-foreground">{new Date(e.starts_at).toLocaleDateString("pt-BR")}</div>
                  </div>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${e.is_active ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>{e.is_active ? "Ativo" : "Inativo"}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, accent }: { icon: any; label: string; value: string; accent?: "success" | "warning" }) {
  const color = accent === "success" ? "text-success bg-success/15" : accent === "warning" ? "text-warning-foreground bg-warning/20" : "text-primary bg-primary/10";
  return (
    <div className="rounded-xl border border-border bg-card p-5 card-shadow">
      <div className="flex items-start justify-between">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="mt-1 text-2xl font-bold">{value}</p>
        </div>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${color}`}><Icon className="h-4 w-4" /></span>
      </div>
    </div>
  );
}
function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5 card-shadow">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-semibold">{title}</h2>{action}
      </div>
      {children}
    </div>
  );
}
function Empty({ children }: { children: React.ReactNode }) {
  return <div className="py-8 text-center text-sm text-muted-foreground">{children}</div>;
}
