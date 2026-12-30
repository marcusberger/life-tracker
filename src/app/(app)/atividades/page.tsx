import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemGrid } from "@/components/item-grid";
import { PageHeader } from "@/components/page-header";
import { GridSkeleton } from "@/components/skeletons";
import { Badge } from "@/components/ui/badge";
import { dayMonthLabel } from "@/lib/dates";
import { getActivities } from "@/lib/data";

export const metadata: Metadata = { title: "Atividades" };

export default function ActivitiesPage() {
  return (
    <>
      <PageHeader
        title="Atividades"
        description="Treinos sincronizados do Strava"
        action={<Badge variant="outline">Integração com Strava em breve</Badge>}
      />
      <Suspense fallback={<GridSkeleton />}>
        <ActivityList />
      </Suspense>
    </>
  );
}

async function ActivityList() {
  const activities = await getActivities(12);
  return (
    <ItemGrid
      category="esporte"
      items={activities.map((a) => ({
        id: a.id,
        title: a.name,
        subtitle: dayMonthLabel(a.date),
        status: a.type,
        minutes: a.minutes,
        extra: a.distanceKm ? `${a.distanceKm} km` : "—",
      }))}
    />
  );
}
