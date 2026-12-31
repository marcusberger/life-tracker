import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemList, NewItemButton } from "@/components/items/item-list";
import { PageHeader } from "@/components/page-header";
import { GridSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Jogos" };

export default function GamesPage() {
  return (
    <>
      <PageHeader title="Jogos" description="Jogando, zerados e no backlog" action={<NewItemButton kind="game" />} />
      <Suspense fallback={<GridSkeleton />}>
        <ItemList kind="game" />
      </Suspense>
    </>
  );
}
