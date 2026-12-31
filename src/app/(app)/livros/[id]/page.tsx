import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemDetailView } from "@/components/items/item-detail";
import { DetailSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Livros" };

export default function BookDetailPage({ params }: PageProps<"/livros/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      {params.then(({ id }) => (
        <ItemDetailView kind="book" id={id} />
      ))}
    </Suspense>
  );
}
