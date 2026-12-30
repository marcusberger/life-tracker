import type { Metadata } from "next";
import { Suspense } from "react";
import { ItemGrid } from "@/components/item-grid";
import { PageHeader } from "@/components/page-header";
import { GridSkeleton } from "@/components/skeletons";
import { getBooks } from "@/lib/data";

export const metadata: Metadata = { title: "Livros" };

export default function BooksPage() {
  return (
    <>
      <PageHeader title="Livros" description="O que você está lendo, já leu e quer ler" />
      <Suspense fallback={<GridSkeleton />}>
        <BookList />
      </Suspense>
    </>
  );
}

async function BookList() {
  const { items, minutes } = await getBooks();
  return (
    <ItemGrid
      category="leitura"
      items={items.map((b) => ({
        id: b.id,
        title: b.title,
        subtitle: b.author,
        status: b.status,
        minutes: minutes.get(b.id) ?? 0,
        progress: b.totalPages ? (b.pagesRead / b.totalPages) * 100 : undefined,
        extra: b.totalPages ? `${b.pagesRead}/${b.totalPages} páginas` : undefined,
      }))}
    />
  );
}
