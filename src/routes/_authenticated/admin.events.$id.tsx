import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, ArrowLeft, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/events/$id")({
  component: EventWorkshops,
});

interface WForm { id?: string; title: string; speaker: string; description: string; capacity: number }
const empty: WForm = { title: "", speaker: "", description: "", capacity: 30 };

function EventWorkshops() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const [editing, setEditing] = useState<WForm | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [capacityWarning, setCapacityWarning] = useState<string | null>(null);

  const { data: event } = useQuery({
    queryKey: ["admin-event", id],
    queryFn: async () => { const { data } = await supabase.from("events").select("*").eq("id", id).single(); return data; },
  });

  const { data: workshops, isLoading } = useQuery({
    queryKey: ["admin-workshops", id],
    queryFn: async () => {
      const { data } = await supabase.from("workshops").select("*").eq("event_id", id).order("title");
      const withCounts = await Promise.all((data ?? []).map(async (w) => {
        const { data: c } = await supabase.rpc("workshop_confirmed_count", { _workshop_id: w.id });
        return { ...w, confirmed: (c as number) ?? 0 };
      }));
      return withCounts;
    },
  });

  useEffect(() => {
    if (!editing || !editing.id || !workshops) { setCapacityWarning(null); return; }
    const orig = workshops.find((w) => w.id === editing.id);
    if (orig && editing.capacity < (orig.confirmed ?? 0)) {
      setCapacityWarning(`Atenção: já há ${orig.confirmed} inscritos confirmados. Reduzir a capacidade não excluirá ninguém, mas a oficina ficará acima da nova capacidade.`);
    } else setCapacityWarning(null);
  }, [editing, workshops]);

  async function save() {
    if (!editing) return;
    const payload = { ...editing, event_id: id }; delete (payload as any).id;
    const { error } = editing.id
      ? await supabase.from("workshops").update(payload).eq("id", editing.id)
      : await supabase.from("workshops").insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success(editing.id ? "Oficina atualizada" : "Oficina criada");
    setEditing(null);
    qc.invalidateQueries({ queryKey: ["admin-workshops", id] });
  }
  async function remove() {
    if (!deleteId) return;
    const { error } = await supabase.from("workshops").delete().eq("id", deleteId);
    if (error) { toast.error(error.message); return; }
    toast.success("Oficina excluída"); setDeleteId(null);
    qc.invalidateQueries({ queryKey: ["admin-workshops", id] });
  }

  return (
    <div className="space-y-6">
      <Link to="/admin/events" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Voltar</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Oficinas de {event?.name}</h1>
          <p className="text-sm text-muted-foreground">Cadastre as oficinas e defina capacidade de cada uma.</p>
        </div>
        <Button onClick={() => setEditing({ ...empty })}><Plus className="mr-2 h-4 w-4" /> Nova oficina</Button>
      </div>

      {isLoading ? <div className="h-32 animate-pulse rounded-xl bg-muted" /> :
        !workshops || workshops.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">Nenhuma oficina cadastrada.</div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {workshops.map((w) => {
              const full = (w.confirmed ?? 0) >= w.capacity;
              const over = (w.confirmed ?? 0) > w.capacity;
              return (
                <div key={w.id} className="rounded-xl border border-border bg-card p-5 card-shadow">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-semibold">{w.title}</h3>
                      {w.speaker && <p className="text-sm text-muted-foreground">com {w.speaker}</p>}
                    </div>
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setEditing({ id: w.id, title: w.title, speaker: w.speaker ?? "", description: w.description ?? "", capacity: w.capacity })}><Pencil className="h-4 w-4" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => setDeleteId(w.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </div>
                  {w.description && <p className="mt-2 text-sm text-muted-foreground">{w.description}</p>}
                  <div className="mt-4 flex items-center justify-between text-sm">
                    <span className={`font-medium ${full ? "text-destructive" : "text-foreground"}`}>{w.confirmed ?? 0} / {w.capacity} vagas</span>
                    {over && <span className="inline-flex items-center gap-1 text-xs text-warning-foreground"><AlertTriangle className="h-3 w-3" /> Acima da capacidade</span>}
                    {full && !over && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs font-medium text-destructive">Esgotada</span>}
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"><div className={`h-full ${over ? "bg-warning" : full ? "bg-destructive" : "bg-primary"}`} style={{ width: `${Math.min(100, ((w.confirmed ?? 0) / w.capacity) * 100)}%` }} /></div>
                </div>
              );
            })}
          </div>
        )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing?.id ? "Editar oficina" : "Nova oficina"}</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="space-y-2"><Label>Título</Label><Input value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></div>
              <div className="space-y-2"><Label>Palestrante / responsável</Label><Input value={editing.speaker} onChange={(e) => setEditing({ ...editing, speaker: e.target.value })} /></div>
              <div className="space-y-2"><Label>Descrição</Label><Textarea rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
              <div className="space-y-2"><Label>Capacidade máxima</Label><Input type="number" min={1} value={editing.capacity} onChange={(e) => setEditing({ ...editing, capacity: Number(e.target.value) })} /></div>
              {capacityWarning && <div className="flex gap-2 rounded-lg border border-warning/40 bg-warning/10 p-3 text-sm text-warning-foreground"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{capacityWarning}</div>}
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setEditing(null)}>Cancelar</Button><Button onClick={save}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir oficina?</AlertDialogTitle><AlertDialogDescription>As inscrições já feitas para esta oficina serão removidas.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={remove}>Excluir</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
