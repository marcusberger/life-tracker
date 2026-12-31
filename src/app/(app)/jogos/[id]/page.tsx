import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemDetailView } from "@/components/items/item-detail";
import { DetailSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Jogos" };

export default function GameDetailPage({ params }: PageProps<"/jogos/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      {params.then(({ id }) => (
        <ItemDetailView kind="game" id={id} />
      ))}
    </Suspense>
  );
}
