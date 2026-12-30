import type { Metadata } from "next";
import { ItemGrid } from "@/components/item-grid";
import { PageHeader } from "@/components/page-header";
import { minutesByItem } from "@/lib/items";
import { books, sessions } from "@/lib/mock-data";

export const metadata: Metadata = { title: "Livros" };

export default function BooksPage() {
  const minutes = minutesByItem(sessions);
  return (
    <>
      <PageHeader title="Livros" description="O que você está lendo, já leu e quer ler" />
      <ItemGrid
        category="leitura"
        items={books.map((b) => ({
          id: b.id,
          title: b.title,
          subtitle: b.author,
          status: b.status,
          minutes: minutes.get(b.id) ?? 0,
          progress: (b.pagesRead / b.totalPages) * 100,
          extra: `${b.pagesRead}/${b.totalPages} páginas`,
        }))}
      />
    </>
  );
}
