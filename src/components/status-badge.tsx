import { cn } from "@/lib/utils";

const registrationLabels: Record<string, { label: string; cls: string }> = {
  awaiting_payment: { label: "Aguardando pagamento", cls: "bg-warning/15 text-warning-foreground border-warning/30" },
  confirmed: { label: "Confirmada", cls: "bg-success/15 text-success border-success/30" },
  cancelled: { label: "Cancelada", cls: "bg-destructive/10 text-destructive border-destructive/30" },
};
const paymentLabels: Record<string, { label: string; cls: string }> = {
  pending: { label: "Pagamento pendente", cls: "bg-muted text-muted-foreground border-border" },
  approved: { label: "Pagamento aprovado", cls: "bg-success/15 text-success border-success/30" },
  cancelled: { label: "Pagamento cancelado", cls: "bg-destructive/10 text-destructive border-destructive/30" },
  refused: { label: "Pagamento recusado", cls: "bg-destructive/10 text-destructive border-destructive/30" },
};

export function StatusBadge({ type, value }: { type: "registration" | "payment"; value: string }) {
  const map = type === "registration" ? registrationLabels : paymentLabels;
  const cfg = map[value] ?? { label: value, cls: "bg-muted text-muted-foreground border-border" };
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium", cfg.cls)}>
      {cfg.label}
    </span>
  );
}
