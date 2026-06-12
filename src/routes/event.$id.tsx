import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SiteHeader, SiteFooter } from "@/components/site-header";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { toast } from "sonner";
import { Calendar, MapPin, ArrowLeft, ArrowRight, Check, CreditCard, QrCode, FileText, CheckCircle2, AlertCircle } from "lucide-react";
import { formatDate, formatCurrency, formatCPF, formatPhone, isValidCPF } from "@/lib/format";

export const Route = createFileRoute("/event/$id")({
  head: () => ({ meta: [{ title: "Inscrição — EventoFé" }] }),
  component: EventDetail,
});

type Step = 0 | 1 | 2 | 3 | 4 | 5;
const steps = ["Dados pessoais", "Igreja", "Oficinas", "Adicional", "Pagamento", "Confirmação"];

interface FormState {
  full_name: string; email: string; cpf: string; phone: string; birth_date: string;
  church: string; denomination: string; role_in_church: string; pastor_name: string;
  workshops: string[];
  notes: string;
  payment_method: "pix" | "credit_card" | "boleto";
  accepted_terms: boolean;
}

const initial: FormState = {
  full_name: "", email: "", cpf: "", phone: "", birth_date: "",
  church: "", denomination: "", role_in_church: "", pastor_name: "",
  workshops: [], notes: "", payment_method: "pix", accepted_terms: false,
};

function EventDetail() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(0);
  const [form, setForm] = useState<FormState>(initial);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{ code: string; id: string } | null>(null);

  const { data: event, isLoading } = useQuery({
    queryKey: ["event", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
      if (error) throw error; return data;
    },
  });

  const { data: workshops } = useQuery({
    queryKey: ["workshops", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("workshops").select("*").eq("event_id", id).order("title");
      if (error) throw error;
      const withCounts = await Promise.all(
        (data ?? []).map(async (w) => {
          const { data: c } = await supabase.rpc("workshop_confirmed_count", { _workshop_id: w.id });
          return { ...w, confirmed: (c as number) ?? 0 };
        })
      );
      return withCounts;
    },
  });

  const maxWorkshops = event?.max_workshops_per_registration ?? 1;

  function update<K extends keyof FormState>(k: K, v: FormState[K]) { setForm((p) => ({ ...p, [k]: v })); }
  function toggleWorkshop(wid: string) {
    setForm((p) => {
      const has = p.workshops.includes(wid);
      if (has) return { ...p, workshops: p.workshops.filter((x) => x !== wid) };
      if (p.workshops.length >= maxWorkshops) {
        toast.warning(`Você pode escolher no máximo ${maxWorkshops} oficina${maxWorkshops > 1 ? "s" : ""}.`);
        return p;
      }
      return { ...p, workshops: [...p.workshops, wid] };
    });
  }

  const stepValid = useMemo(() => {
    switch (step) {
      case 0:
        return form.full_name.trim().length >= 3 && /\S+@\S+\.\S+/.test(form.email)
          && isValidCPF(form.cpf) && form.phone.replace(/\D/g, "").length >= 10 && !!form.birth_date;
      case 1: return form.church.trim().length > 1;
      case 2: return form.workshops.length > 0 || (workshops?.length ?? 0) === 0;
      case 3: return true;
      case 4: return form.accepted_terms;
      default: return true;
    }
  }, [step, form, workshops]);

  async function submitRegistration() {
    if (!event) return;
    setSubmitting(true);
    try {
      const { data: existing } = await supabase
        .from("registrations")
        .select("id")
        .eq("event_id", event.id)
        .or(`email.eq.${form.email.toLowerCase()},cpf.eq.${form.cpf.replace(/\D/g, "")}`)
        .neq("registration_status", "cancelled")
        .maybeSingle();
      if (existing) {
        toast.error("Já existe uma inscrição ativa com este e-mail ou CPF para este evento.");
        setSubmitting(false);
        return;
      }

      const { data: reg, error } = await supabase.from("registrations").insert({
        event_id: event.id,
        full_name: form.full_name.trim(),
        email: form.email.trim().toLowerCase(),
        cpf: form.cpf.replace(/\D/g, ""),
        phone: form.phone,
        birth_date: form.birth_date,
        church: form.church,
        denomination: form.denomination,
        role_in_church: form.role_in_church,
        pastor_name: form.pastor_name,
        notes: form.notes,
        payment_method: form.payment_method,
        amount: Number(event.price),
      }).select().single();
      if (error || !reg) throw error;

      if (form.workshops.length > 0) {
        const rows = form.workshops.map((wid) => ({ registration_id: reg.id, workshop_id: wid }));
        await supabase.from("registration_workshops").insert(rows);
      }
      setConfirmation({ code: reg.confirmation_code, id: reg.id });
      setStep(5);
      toast.success("Inscrição realizada! Enviamos um e-mail de confirmação fictício para " + reg.email);
    } catch (err: any) {
      toast.error(err.message ?? "Erro ao realizar inscrição.");
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading) return <div className="flex min-h-screen items-center justify-center bg-background">Carregando…</div>;
  if (!event) return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <main className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">Evento não encontrado</h1>
        <Link to="/" className="mt-4 inline-block text-primary">Voltar</Link>
      </main>
    </div>
  );

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <SiteHeader />
      <section className="hero-gradient text-white">
        <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-14">
          <Link to="/" className="inline-flex items-center gap-1.5 text-sm text-white/80 hover:text-white"><ArrowLeft className="h-4 w-4" /> Eventos</Link>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{event.name}</h1>
          {event.summary && <p className="mt-3 max-w-2xl text-white/85">{event.summary}</p>}
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/90">
            <span className="inline-flex items-center gap-2"><Calendar className="h-4 w-4" /> {formatDate(event.starts_at)} — {formatDate(event.ends_at)}</span>
            <span className="inline-flex items-center gap-2"><MapPin className="h-4 w-4" /> {event.location}</span>
            <span className="rounded-full bg-white/15 px-3 py-0.5 font-medium">{Number(event.price) > 0 ? formatCurrency(Number(event.price)) : "Gratuito"}</span>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
        {step < 5 && (
          <ol className="mb-8 flex flex-wrap items-center gap-2 text-xs">
            {steps.slice(0, 5).map((s, i) => (
              <li key={s} className={`flex items-center gap-2 rounded-full px-3 py-1.5 ${i === step ? "bg-primary text-primary-foreground font-medium" : i < step ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
                {i < step ? <Check className="h-3 w-3" /> : <span className="grid h-4 w-4 place-items-center rounded-full bg-current/20 text-[10px] font-bold">{i + 1}</span>}
                <span className="hidden sm:inline">{s}</span>
              </li>
            ))}
          </ol>
        )}

        <div className="rounded-2xl border border-border bg-card p-6 card-shadow sm:p-8">
          {step === 0 && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Dados pessoais</h2>
              <Field label="Nome completo"><Input value={form.full_name} onChange={(e) => update("full_name", e.target.value)} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="E-mail"><Input type="email" value={form.email} onChange={(e) => update("email", e.target.value)} /></Field>
                <Field label="CPF"><Input value={formatCPF(form.cpf)} onChange={(e) => update("cpf", e.target.value)} placeholder="000.000.000-00" /></Field>
                <Field label="Telefone / WhatsApp"><Input value={formatPhone(form.phone)} onChange={(e) => update("phone", e.target.value)} placeholder="(11) 99999-9999" /></Field>
                <Field label="Data de nascimento"><Input type="date" value={form.birth_date} onChange={(e) => update("birth_date", e.target.value)} /></Field>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Informações eclesiásticas</h2>
              <Field label="Igreja local"><Input value={form.church} onChange={(e) => update("church", e.target.value)} /></Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Denominação"><Input value={form.denomination} onChange={(e) => update("denomination", e.target.value)} /></Field>
                <Field label="Cargo / Função"><Input value={form.role_in_church} onChange={(e) => update("role_in_church", e.target.value)} placeholder="Diácono, líder de jovens..." /></Field>
              </div>
              <Field label="Pastor responsável"><Input value={form.pastor_name} onChange={(e) => update("pastor_name", e.target.value)} /></Field>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-xl font-semibold">Oficinas</h2>
                <p className="text-sm text-muted-foreground">Você pode escolher até {maxWorkshops} oficina{maxWorkshops > 1 ? "s" : ""}.</p>
              </div>
              {!workshops || workshops.length === 0 ? (
                <p className="rounded-md bg-muted p-4 text-sm text-muted-foreground">Este evento não possui oficinas — siga para a próxima etapa.</p>
              ) : workshops.map((w) => {
                const full = (w.confirmed ?? 0) >= w.capacity;
                const checked = form.workshops.includes(w.id);
                return (
                  <label key={w.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${checked ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"} ${full ? "cursor-not-allowed opacity-60" : ""}`}>
                    <Checkbox checked={checked} disabled={full || (!checked && form.workshops.length >= maxWorkshops)} onCheckedChange={() => !full && toggleWorkshop(w.id)} className="mt-0.5" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-medium">{w.title}</h3>
                        {full ? <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">Esgotada</span>
                          : <span className="text-xs text-muted-foreground">{w.capacity - (w.confirmed ?? 0)} / {w.capacity} vagas</span>}
                      </div>
                      {w.speaker && <p className="text-sm text-muted-foreground">com {w.speaker}</p>}
                      {w.description && <p className="mt-1 text-sm text-muted-foreground">{w.description}</p>}
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-xl font-semibold">Informações adicionais</h2>
              <Field label="Restrições alimentares, necessidades especiais ou observações médicas">
                <Textarea rows={5} value={form.notes} onChange={(e) => update("notes", e.target.value)} placeholder="Opcional — informe se há algo que devemos saber." />
              </Field>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              <div>
                <h2 className="text-xl font-semibold">Pagamento</h2>
                <p className="text-sm text-muted-foreground">Escolha a forma de pagamento. Esta é uma simulação.</p>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted p-4">
                <span className="text-sm text-muted-foreground">Valor total</span>
                <span className="text-2xl font-bold">{Number(event.price) > 0 ? formatCurrency(Number(event.price)) : "Gratuito"}</span>
              </div>
              <RadioGroup value={form.payment_method} onValueChange={(v) => update("payment_method", v as FormState["payment_method"])} className="space-y-2">
                {[
                  { v: "pix", icon: QrCode, t: "Pix", d: "Aprovação imediata" },
                  { v: "credit_card", icon: CreditCard, t: "Cartão de crédito", d: "Em até 12x" },
                  { v: "boleto", icon: FileText, t: "Boleto bancário", d: "Compensação em 1-3 dias" },
                ].map((opt) => (
                  <label key={opt.v} className={`flex cursor-pointer items-center gap-3 rounded-lg border p-4 transition ${form.payment_method === opt.v ? "border-primary bg-primary/5" : "border-border"}`}>
                    <RadioGroupItem value={opt.v} />
                    <opt.icon className="h-5 w-5 text-muted-foreground" />
                    <div className="flex-1"><div className="font-medium">{opt.t}</div><div className="text-xs text-muted-foreground">{opt.d}</div></div>
                  </label>
                ))}
              </RadioGroup>
              <label className="flex items-start gap-2 text-sm">
                <Checkbox checked={form.accepted_terms} onCheckedChange={(v) => update("accepted_terms", !!v)} className="mt-0.5" />
                <span className="text-muted-foreground">Concordo com o tratamento dos meus dados conforme a <a className="text-primary underline">Política de Privacidade (LGPD)</a>.</span>
              </label>
            </div>
          )}

          {step === 5 && confirmation && (
            <div className="space-y-6 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/15 text-success"><CheckCircle2 className="h-8 w-8" /></div>
              <div>
                <h2 className="text-2xl font-bold">Inscrição realizada!</h2>
                <p className="mt-2 text-muted-foreground">Enviamos um e-mail de confirmação fictício para <strong>{form.email}</strong>.</p>
              </div>
              <div className="mx-auto inline-flex flex-col items-center rounded-xl border border-border bg-muted/30 p-6">
                <div className="grid h-40 w-40 place-items-center rounded-lg bg-white p-3 elevated-shadow">
                  <img alt="QR Code de confirmação" src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(confirmation.code)}`} className="h-full w-full" />
                </div>
                <p className="mt-3 text-xs text-muted-foreground">Código de confirmação</p>
                <p className="font-mono text-lg font-semibold">{confirmation.code}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-5 text-left text-sm">
                <h3 className="mb-3 font-semibold">Resumo</h3>
                <dl className="space-y-2">
                  <Row k="Evento" v={event.name} />
                  <Row k="Nome" v={form.full_name} />
                  <Row k="E-mail" v={form.email} />
                  <Row k="CPF" v={formatCPF(form.cpf)} />
                  <Row k="Igreja" v={form.church} />
                  <Row k="Oficinas" v={form.workshops.length > 0 ? form.workshops.map((id) => workshops?.find((w) => w.id === id)?.title).filter(Boolean).join(", ") : "Nenhuma"} />
                  <Row k="Pagamento" v={form.payment_method === "pix" ? "Pix" : form.payment_method === "credit_card" ? "Cartão de crédito" : "Boleto"} />
                  <Row k="Valor" v={formatCurrency(Number(event.price))} />
                </dl>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => navigate({ to: "/status" })} variant="outline">Consultar status</Button>
                <Button onClick={() => navigate({ to: "/" })}>Voltar ao início</Button>
              </div>
            </div>
          )}

          {step < 5 && (
            <div className="mt-8 flex items-center justify-between border-t border-border pt-6">
              <Button type="button" variant="ghost" disabled={step === 0} onClick={() => setStep((s) => (s - 1) as Step)}>
                <ArrowLeft className="mr-1 h-4 w-4" /> Voltar
              </Button>
              {step < 4 ? (
                <Button type="button" disabled={!stepValid} onClick={() => setStep((s) => (s + 1) as Step)}>
                  Avançar <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              ) : (
                <Button type="button" disabled={!stepValid || submitting} onClick={submitRegistration}>
                  {submitting ? "Processando..." : "Finalizar inscrição"}
                </Button>
              )}
            </div>
          )}

          {step === 0 && !stepValid && (form.cpf.length > 0 || form.email.length > 0) && (
            <p className="mt-4 inline-flex items-center gap-1.5 text-xs text-muted-foreground"><AlertCircle className="h-3.5 w-3.5" /> Preencha todos os campos com dados válidos para continuar.</p>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="space-y-2"><Label>{label}</Label>{children}</div>;
}
function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-3 border-b border-border/60 pb-1.5 last:border-0"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v}</dd></div>;
}
