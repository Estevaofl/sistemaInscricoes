import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/site-header";
import { Calendar, MapPin, ArrowRight, ShieldCheck, Sparkles, Users } from "lucide-react";
import { formatDate, formatCurrency } from "@/lib/format";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Eventos disponíveis — EventoFé" },
      { name: "description", content: "Escolha um evento e faça sua inscrição em poucos minutos." },
    ],
  }),
  component: Index,
});

function Index() {
  const { data: events, isLoading } = useQuery({
    queryKey: ["public-events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("events")
        .select("*")
        .eq("is_active", true)
        .order("starts_at", { ascending: true });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="flex-1">
        <section className="hero-gradient relative overflow-hidden text-white">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:py-24">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
                <Sparkles className="h-3.5 w-3.5" /> Inscrições abertas
              </span>
              <h1 className="mt-6 text-4xl font-bold leading-tight sm:text-5xl">
                Inscreva-se no próximo<br/>evento da sua igreja.
              </h1>
              <p className="mt-4 max-w-xl text-base text-white/80 sm:text-lg">
                Plataforma segura, simples e em conformidade com a LGPD. Garanta sua vaga em oficinas, escolha como pagar e receba seu comprovante na hora.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a href="#eventos" className="inline-flex items-center gap-2 rounded-md bg-white px-5 py-3 text-sm font-semibold text-brand-dark transition hover:bg-white/90">
                  Ver eventos <ArrowRight className="h-4 w-4" />
                </a>
                <Link to="/status" className="inline-flex items-center gap-2 rounded-md border border-white/30 bg-white/5 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/10">
                  Consultar inscrição
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="eventos" className="mx-auto w-full max-w-6xl px-4 py-12 sm:py-16">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Eventos disponíveis</h2>
              <p className="mt-1 text-sm text-muted-foreground">Selecione um evento para iniciar sua inscrição.</p>
            </div>
          </div>

          {isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-72 animate-pulse rounded-xl bg-muted" />
              ))}
            </div>
          ) : !events || events.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
              <Calendar className="mx-auto h-10 w-10 text-muted-foreground" />
              <h3 className="mt-4 text-lg font-semibold">Nenhum evento ativo no momento</h3>
              <p className="mt-1 text-sm text-muted-foreground">Volte em breve — novos eventos serão divulgados aqui.</p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {events.map((e) => (
                <Link
                  key={e.id}
                  to="/event/$id"
                  params={{ id: e.id }}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-card card-shadow transition hover:elevated-shadow hover:-translate-y-0.5"
                >
                  <div className="hero-gradient relative h-32 overflow-hidden">
                    {e.banner_url && <img src={e.banner_url} alt={e.name} className="h-full w-full object-cover opacity-90" />}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-lg font-semibold leading-snug text-foreground group-hover:text-primary">{e.name}</h3>
                    {e.summary && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{e.summary}</p>}
                    <dl className="mt-4 space-y-1.5 text-sm">
                      <div className="flex items-center gap-2 text-muted-foreground"><Calendar className="h-4 w-4 shrink-0" /> {formatDate(e.starts_at)}</div>
                      <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="h-4 w-4 shrink-0" /> <span className="truncate">{e.location}</span></div>
                    </dl>
                    <div className="mt-5 flex items-center justify-between border-t border-border pt-4">
                      <span className="text-sm font-semibold text-foreground">{e.price > 0 ? formatCurrency(Number(e.price)) : "Gratuito"}</span>
                      <span className="inline-flex items-center gap-1 text-sm font-medium text-primary">Inscrever-se <ArrowRight className="h-3.5 w-3.5" /></span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="border-t border-border bg-muted/30">
          <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-12 sm:grid-cols-3">
            {[
              { icon: ShieldCheck, t: "Conformidade LGPD", d: "Seus dados são armazenados com segurança e usados apenas para o evento." },
              { icon: Users, t: "Vagas em tempo real", d: "Controle automático de oficinas — sem overbooking." },
              { icon: Sparkles, t: "Inscrição em minutos", d: "Formulário simples, multi-etapas e otimizado para celular." },
            ].map((it, i) => (
              <div key={i} className="flex gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><it.icon className="h-5 w-5" /></span>
                <div className="min-w-0">
                  <h4 className="font-semibold">{it.t}</h4>
                  <p className="mt-1 text-sm text-muted-foreground">{it.d}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
