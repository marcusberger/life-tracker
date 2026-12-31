import type { Metadata } from "next";
import { Suspense } from "react";
import { Plus } from "lucide-react";
import { ActivityFormDialog } from "@/components/forms/activity-form-dialog";
import { ActivityList } from "@/components/items/item-list";
import { PageHeader } from "@/components/page-header";
import { GridSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Atividades" };

export default function ActivitiesPage() {
  return (
    <>
      <PageHeader
        title="Atividades"
        description="Treinos e atividades físicas (integração com Strava em breve)"
        action={
          <ActivityFormDialog
            trigger={{
              children: (
                <>
                  <Plus data-icon="inline-start" />
                  Nova atividade
                </>
              ),
            }}
          />
        }
      />
      <Suspense fallback={<GridSkeleton />}>
        <ActivityList />
      </Suspense>
    </>
  );
}
