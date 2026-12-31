import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemList, NewItemButton } from "@/components/items/item-list";
import { PageHeader } from "@/components/page-header";
import { GridSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Estudos" };

export default function StudiesPage() {
  return (
    <>
      <PageHeader title="Estudos" description="Tópicos que você está estudando" action={<NewItemButton kind="study" />} />
      <Suspense fallback={<GridSkeleton />}>
        <ItemList kind="study" />
      </Suspense>
    </>
  );
}
