import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Search, Eye } from "lucide-react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/status-badge";
import { formatCPF, formatDateTime, formatCurrency } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/registrations")({
  component: RegistrationsAdmin,
});

function RegistrationsAdmin() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("");
  const [viewing, setViewing] = useState<any | null>(null);

  const { data: events } = useQuery({
    queryKey: ["events-min-admin"],
    queryFn: async () => (await supabase.from("events").select("id,name")).data ?? [],
  });

  const { data: registrations, isLoading } = useQuery({
    queryKey: ["admin-registrations"],
    queryFn: async () => {
      const { data, error } = await supabase.from("registrations").select("*").order("created_at", { ascending: false });
      if (error) throw error; return data;
    },
  });

  async function updateStatus(reg: any, field: "payment_status" | "registration_status", value: string) {
    const update: any = { [field]: value };
    if (field === "payment_status" && value === "approved") update.registration_status = "confirmed";
    if (field === "payment_status" && (value === "cancelled" || value === "refused")) update.registration_status = "cancelled";
    const { error } = await supabase.from("registrations").update(update).eq("id", reg.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Atualizado");
    qc.invalidateQueries({ queryKey: ["admin-registrations"] });
    if (viewing?.id === reg.id) setViewing({ ...viewing, ...update });
  }

  const filtered = (registrations ?? []).filter((r) => {
    if (!filter) return true;
    const f = filter.toLowerCase();
    return r.full_name.toLowerCase().includes(f) || r.email.toLowerCase().includes(f) || r.cpf.includes(filter.replace(/\D/g, ""));
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Inscritos</h1>
        <p className="text-sm text-muted-foreground">Gerencie status e dados de cada inscrição.</p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Buscar por nome, e-mail ou CPF…" className="pl-9" />
      </div>

      {isLoading ? <div className="h-40 animate-pulse rounded-xl bg-muted" /> :
        filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">Nenhuma inscrição encontrada.</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-card card-shadow">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr><th className="px-4 py-3">Nome</th><th className="px-4 py-3">Evento</th><th className="px-4 py-3">Inscrição</th><th className="px-4 py-3">Pagamento</th><th className="px-4 py-3">Data</th><th className="px-4 py-3"></th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3"><div className="font-medium">{r.full_name}</div><div className="text-xs text-muted-foreground">{r.email}</div></td>
                    <td className="px-4 py-3 text-muted-foreground">{events?.find((e) => e.id === r.event_id)?.name ?? "—"}</td>
                    <td className="px-4 py-3"><StatusBadge type="registration" value={r.registration_status} /></td>
                    <td className="px-4 py-3"><StatusBadge type="payment" value={r.payment_status} /></td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{formatDateTime(r.created_at)}</td>
                    <td className="px-4 py-3 text-right"><Button size="sm" variant="ghost" onClick={() => setViewing(r)}><Eye className="h-4 w-4" /></Button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>Detalhes da inscrição</DialogTitle></DialogHeader>
          {viewing && (
            <div className="space-y-4 text-sm">
              <Section title="Dados pessoais">
                <Row k="Nome" v={viewing.full_name} />
                <Row k="E-mail" v={viewing.email} />
                <Row k="CPF" v={formatCPF(viewing.cpf)} />
                <Row k="Telefone" v={viewing.phone} />
                <Row k="Nascimento" v={viewing.birth_date} />
              </Section>
              <Section title="Igreja">
                <Row k="Igreja" v={viewing.church ?? "—"} />
                <Row k="Denominação" v={viewing.denomination ?? "—"} />
                <Row k="Cargo" v={viewing.role_in_church ?? "—"} />
                <Row k="Pastor" v={viewing.pastor_name ?? "—"} />
              </Section>
              <Section title="Inscrição">
                <Row k="Código" v={viewing.confirmation_code} />
                <Row k="Valor" v={formatCurrency(Number(viewing.amount))} />
                <Row k="Forma de pagamento" v={viewing.payment_method ?? "—"} />
                <Row k="Observações" v={viewing.notes || "—"} />
              </Section>
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Status de pagamento</label>
                  <select value={viewing.payment_status} onChange={(e) => updateStatus(viewing, "payment_status", e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                    <option value="pending">Pendente</option><option value="approved">Aprovado</option><option value="cancelled">Cancelado</option><option value="refused">Recusado</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Status da inscrição</label>
                  <select value={viewing.registration_status} onChange={(e) => updateStatus(viewing, "registration_status", e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                    <option value="awaiting_payment">Aguardando pagamento</option><option value="confirmed">Confirmada</option><option value="cancelled">Cancelada</option>
                  </select>
                </div>
              </div>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setViewing(null)}>Fechar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (<div className="rounded-lg border border-border p-4"><h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</h3><dl className="space-y-1">{children}</dl></div>);
}
function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v}</dd></div>;
}
