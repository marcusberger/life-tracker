import type { Metadata } from "next";
import { ItemGrid } from "@/components/item-grid";
import { PageHeader } from "@/components/page-header";
import { minutesByItem } from "@/lib/items";
import { games, sessions } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Jogos" };

export default function GamesPage() {
  const minutes = minutesByItem(sessions);
  return (
    <>
      <PageHeader title="Jogos" description="Jogando, zerados e no backlog" />
      <ItemGrid
        category="jogos"
        items={games.map((g) => ({
          id: g.id,
          title: g.title,
          subtitle: g.platform,
          status: g.status,
          minutes: minutes.get(g.id) ?? 0,
          progress: g.progress,
          extra: `${g.progress}% concluído`,
        }))}
      />
    </>
  );
}
