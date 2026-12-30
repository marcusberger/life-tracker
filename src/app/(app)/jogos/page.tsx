import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemGrid } from "@/components/item-grid";
import { PageHeader } from "@/components/page-header";
import { GridSkeleton } from "@/components/skeletons";
import { getGames } from "@/lib/data";

export const metadata: Metadata = { title: "Jogos" };

export default function GamesPage() {
  return (
    <>
      <PageHeader title="Jogos" description="Jogando, zerados e no backlog" />
      <Suspense fallback={<GridSkeleton />}>
        <GameList />
      </Suspense>
    </>
  );
}

async function GameList() {
  const { items, minutes } = await getGames();
  return (
    <ItemGrid
      category="jogos"
      items={items.map((g) => ({
        id: g.id,
        title: g.title,
        subtitle: g.platform,
        status: g.status,
        minutes: minutes.get(g.id) ?? 0,
        progress: g.progress,
        extra: `${g.progress}% concluído`,
      }))}
    />
  );
}
