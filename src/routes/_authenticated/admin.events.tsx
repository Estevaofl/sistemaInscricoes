import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2, Settings2 } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/admin/events")({
  component: EventsAdmin,
});

interface EventForm {
  id?: string; name: string; summary: string; description: string; location: string;
  banner_url: string; starts_at: string; ends_at: string; price: number;
  max_workshops_per_registration: number; is_active: boolean;
}
const empty: EventForm = { name: "", summary: "", description: "", location: "", banner_url: "", starts_at: "", ends_at: "", price: 0, max_workshops_per_registration: 1, is_active: true };

function EventsAdmin() {
  const qc = useQueryClient();
  const [editing, setEditing] = useState<EventForm | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data: events, isLoading } = useQuery({
    queryKey: ["admin-events"],
    queryFn: async () => {
      const { data, error } = await supabase.from("events").select("*").order("starts_at", { ascending: false });
      if (error) throw error; return data;
    },
  });

  async function save() {
    if (!editing) return;
    const payload = { ...editing }; delete (payload as any).id;
    const { error } = editing.id
      ? await supabase.from("events").update(payload).eq("id", editing.id)
      : await supabase.from("events").insert(payload);
    if (error) { toast.error(error.message); return; }
    toast.success(editing.id ? "Evento atualizado" : "Evento criado");
    setEditing(null);
    qc.invalidateQueries({ queryKey: ["admin-events"] });
  }

  async function remove() {
    if (!deleteId) return;
    const { error } = await supabase.from("events").delete().eq("id", deleteId);
    if (error) { toast.error(error.message); return; }
    toast.success("Evento excluído");
    setDeleteId(null);
    qc.invalidateQueries({ queryKey: ["admin-events"] });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Eventos</h1>
          <p className="text-sm text-muted-foreground">Crie e gerencie os eventos da sua organização.</p>
        </div>
        <Button onClick={() => setEditing({ ...empty })}><Plus className="mr-2 h-4 w-4" /> Novo evento</Button>
      </div>

      {isLoading ? <div className="h-32 animate-pulse rounded-xl bg-muted" /> :
        !events || events.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-muted-foreground">Nenhum evento. Crie o primeiro!</div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card card-shadow">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <tr><th className="px-4 py-3">Nome</th><th className="px-4 py-3">Data</th><th className="px-4 py-3">Local</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"></th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {events.map((e) => (
                  <tr key={e.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">{e.name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDate(e.starts_at)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{e.location}</td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs ${e.is_active ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>{e.is_active ? "Ativo" : "Inativo"}</span></td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <Link to="/admin/events/$id" params={{ id: e.id }}><Button size="sm" variant="ghost"><Settings2 className="h-4 w-4" /></Button></Link>
                        <Button size="sm" variant="ghost" onClick={() => setEditing({
                          id: e.id, name: e.name, summary: e.summary ?? "", description: e.description ?? "",
                          location: e.location, banner_url: e.banner_url ?? "",
                          starts_at: e.starts_at.slice(0, 16), ends_at: e.ends_at.slice(0, 16),
                          price: Number(e.price), max_workshops_per_registration: e.max_workshops_per_registration, is_active: e.is_active,
                        })}><Pencil className="h-4 w-4" /></Button>
                        <Button size="sm" variant="ghost" onClick={() => setDeleteId(e.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? "Editar evento" : "Novo evento"}</DialogTitle></DialogHeader>
          {editing && (
            <div className="space-y-4">
              <div className="space-y-2"><Label>Nome</Label><Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} /></div>
              <div className="space-y-2"><Label>Resumo</Label><Input value={editing.summary} onChange={(e) => setEditing({ ...editing, summary: e.target.value })} /></div>
              <div className="space-y-2"><Label>Descrição</Label><Textarea rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} /></div>
              <div className="space-y-2"><Label>Local</Label><Input value={editing.location} onChange={(e) => setEditing({ ...editing, location: e.target.value })} /></div>
              <div className="space-y-2"><Label>URL do banner (opcional)</Label><Input value={editing.banner_url} onChange={(e) => setEditing({ ...editing, banner_url: e.target.value })} /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2"><Label>Início</Label><Input type="datetime-local" value={editing.starts_at} onChange={(e) => setEditing({ ...editing, starts_at: e.target.value })} /></div>
                <div className="space-y-2"><Label>Término</Label><Input type="datetime-local" value={editing.ends_at} onChange={(e) => setEditing({ ...editing, ends_at: e.target.value })} /></div>
                <div className="space-y-2"><Label>Preço (R$)</Label><Input type="number" min={0} step="0.01" value={editing.price} onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })} /></div>
                <div className="space-y-2"><Label>Máx. oficinas por inscrição</Label><Input type="number" min={1} value={editing.max_workshops_per_registration} onChange={(e) => setEditing({ ...editing, max_workshops_per_registration: Number(e.target.value) })} /></div>
              </div>
              <label className="flex items-center justify-between rounded-lg border border-border p-3"><span className="text-sm">Evento ativo (visível ao público)</span><Switch checked={editing.is_active} onCheckedChange={(v) => setEditing({ ...editing, is_active: v })} /></label>
            </div>
          )}
          <DialogFooter><Button variant="outline" onClick={() => setEditing(null)}>Cancelar</Button><Button onClick={save}>Salvar</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Excluir evento?</AlertDialogTitle><AlertDialogDescription>Esta ação removerá o evento e todas as inscrições/oficinas vinculadas.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancelar</AlertDialogCancel><AlertDialogAction onClick={remove}>Excluir</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
