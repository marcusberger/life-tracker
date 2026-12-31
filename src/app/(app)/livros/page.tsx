import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemList, NewItemButton } from "@/components/items/item-list";
import { PageHeader } from "@/components/page-header";
import { GridSkeleton } from "@/components/skeletons";

export const metadata: Metadata = { title: "Livros" };

export default function BooksPage() {
  return (
    <>
      <PageHeader title="Livros" description="O que você está lendo, já leu e quer ler" action={<NewItemButton kind="book" />} />
      <Suspense fallback={<GridSkeleton />}>
        <ItemList kind="book" />
      </Suspense>
    </>
  );
}
