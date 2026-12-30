import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemGrid } from "@/components/item-grid";
import { PageHeader } from "@/components/page-header";
import { GridSkeleton } from "@/components/skeletons";
import { getStudyTopics } from "@/lib/data";

export const metadata: Metadata = { title: "Estudos" };

export default function StudiesPage() {
  return (
    <>
      <PageHeader title="Estudos" description="Tópicos que você está estudando" />
      <Suspense fallback={<GridSkeleton />}>
        <TopicList />
      </Suspense>
    </>
  );
}

async function TopicList() {
  const { items, minutes } = await getStudyTopics();
  return (
    <ItemGrid
      category="estudos"
      items={items.map((t) => ({
        id: t.id,
        title: t.title,
        status: t.status,
        minutes: minutes.get(t.id) ?? 0,
        progress: t.progress,
        extra: `${t.progress}% concluído`,
      }))}
    />
  );
}
