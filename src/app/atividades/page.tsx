import type { Metadata } from "next";
import { ItemGrid } from "@/components/item-grid";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { dayMonthLabel } from "@/lib/dates";
import { activities } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Atividades" };

export default function ActivitiesPage() {
  return (
    <>
      <PageHeader
        title="Atividades"
        description="Treinos sincronizados do Strava"
        action={<Badge variant="outline">Integração com Strava em breve</Badge>}
      />
      <ItemGrid
        category="esporte"
        items={activities.slice(0, 12).map((a) => ({
          id: a.id,
          title: a.name,
          subtitle: dayMonthLabel(a.date),
          status: a.type,
          minutes: a.minutes,
          extra: a.distanceKm ? `${a.distanceKm} km` : "—",
        }))}
      />
    </>
  );
}
