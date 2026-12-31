import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemDetailView } from "@/components/items/item-detail";
import { DetailSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Estudos" };

export default function StudyDetailPage({ params }: PageProps<"/estudos/[id]">) {
  return (
    <Suspense fallback={<DetailSkeleton />}>
      {params.then(({ id }) => (
        <ItemDetailView kind="study" id={id} />
      ))}
    </Suspense>
  );
}
