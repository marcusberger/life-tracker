import type { Metadata } from "next";
import { ItemGrid } from "@/components/item-grid";
import { PageHeader } from "@/components/page-header";
import { minutesByItem } from "@/lib/items";
import { sessions, studyTopics } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Estudos" };

export default function StudiesPage() {
  const minutes = minutesByItem(sessions);
  return (
    <>
      <PageHeader title="Estudos" description="Tópicos que você está estudando" />
      <ItemGrid
        category="estudos"
        items={studyTopics.map((t) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          minutes: minutes.get(t.id) ?? 0,
          progress: t.progress,
          extra: `${t.progress}% concluído`,
        }))}
      />
    </>
  );
}
