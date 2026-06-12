import { createFileRoute } from "@tanstack/react-router";
import { AdminLayoutRoute } from "@/components/admin-shell";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminLayoutRoute,
});
