import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/site-header";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Search } from "lucide-react";
import { formatDateTime, formatCurrency } from "@/lib/format";
import { StatusBadge } from "@/components/status-badge";

export const Route = createFileRoute("/status")({
  head: () => ({ meta: [{ title: "Consultar inscrição — EventoFé" }] }),
  component: StatusPage,
});

function StatusPage() {
  const [eventId, setEventId] = useState("");
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState<{ eventId: string; query: string } | null>(null);

  const { data: events } = useQuery({
    queryKey: ["public-events-min"],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("id,name").order("starts_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const { data: result, isFetching } = useQuery({
    queryKey: ["lookup", submitted],
    enabled: !!submitted,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("lookup_registration", {
        _event_id: submitted!.eventId,
        _query: submitted!.query,
      });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
        <h1 className="text-3xl font-bold tracking-tight">Minha inscrição</h1>
        <p className="mt-2 text-muted-foreground">Consulte o status da sua inscrição informando o evento e seu e-mail ou CPF.</p>

        <form
          onSubmit={(e) => { e.preventDefault(); if (eventId && query) setSubmitted({ eventId, query }); }}
          className="mt-8 space-y-4 rounded-xl border border-border bg-card p-6 card-shadow"
        >
          <div className="space-y-2">
            <Label>Evento</Label>
            <select required value={eventId} onChange={(e) => setEventId(e.target.value)} className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="">Selecione um evento</option>
              {events?.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </div>
          <div className="space-y-2">
            <Label>E-mail ou CPF</Label>
            <Input required value={query} onChange={(e) => setQuery(e.target.value)} placeholder="seu@email.com ou 000.000.000-00" />
          </div>
          <Button type="submit" className="w-full"><Search className="mr-2 h-4 w-4" /> Consultar</Button>
        </form>

        {submitted && (
          <div className="mt-6">
            {isFetching ? (
              <div className="h-32 animate-pulse rounded-xl bg-muted" />
            ) : !result || result.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card p-8 text-center text-muted-foreground">
                Nenhuma inscrição encontrada com os dados informados.
              </div>
            ) : (
              <div className="space-y-3">
                {result.map((r) => (
                  <div key={r.id} className="rounded-xl border border-border bg-card p-5 card-shadow">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="font-semibold">{r.full_name}</h3>
                        <p className="text-sm text-muted-foreground">{r.email}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge type="registration" value={r.registration_status} />
                        <StatusBadge type="payment" value={r.payment_status} />
                      </div>
                    </div>
                    <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-border pt-4 text-sm">
                      <div><dt className="text-muted-foreground">Código</dt><dd className="font-mono font-medium">{r.confirmation_code}</dd></div>
                      <div><dt className="text-muted-foreground">Valor</dt><dd className="font-medium">{formatCurrency(Number(r.amount))}</dd></div>
                      <div className="col-span-2"><dt className="text-muted-foreground">Inscrito em</dt><dd>{formatDateTime(r.created_at)}</dd></div>
                    </dl>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
