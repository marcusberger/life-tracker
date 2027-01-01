"use client";

import { useId, useState, useTransition, type KeyboardEvent } from "react";
import { Search } from "lucide-react";
import { BookCover } from "@/components/book-cover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { searchBooks, type BookSearchResult } from "@/lib/actions";

/** Busca livros no Open Library e devolve o escolhido para preencher o formulário. */
export function BookSearch({ onSelect }: { onSelect: (book: BookSearchResult) => void }) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<BookSearchResult[] | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  function search() {
    setError(undefined);
    startTransition(async () => {
      const res = await searchBooks(query);
      if ("error" in res) {
        setError(res.error);
        setResults(null);
      } else {
        setResults(res.results);
      }
    });
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    // Enter aqui busca, em vez de enviar o formulário do livro.
    if (e.key === "Enter") {
      e.preventDefault();
      search();
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed p-3">
      <label htmlFor={inputId} className="text-sm font-medium">
        Buscar no Open Library
      </label>
      <div className="flex gap-2">
        <Input
          id={inputId}
          type="search"
          placeholder="Título, autor ou ISBN"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
          aria-describedby={error ? errorId : undefined}
        />
        <Button type="button" variant="secondary" onClick={search} disabled={pending || query.trim().length < 2}>
          <Search data-icon="inline-start" />
          {pending ? "Buscando..." : "Buscar"}
        </Button>
      </div>
      {error && (
        <p id={errorId} className="text-xs text-destructive" role="alert">
          {error}
        </p>
      )}
      {results && (
        <div aria-live="polite">
          {results.length === 0 ? (
            <p className="text-xs text-muted-foreground">Nenhum livro encontrado.</p>
          ) : (
            <ul className="flex max-h-60 flex-col gap-1 overflow-y-auto">
              {results.map((book) => (
                <li key={book.key}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(book);
                      setResults(null);
                    }}
                    className="flex w-full items-center gap-3 rounded-md p-1.5 text-left transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                  >
                    <BookCover url={book.coverUrl} title={book.title} className="h-12 w-8" />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium">{book.title}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {[book.author, book.totalPages && `${book.totalPages} páginas`].filter(Boolean).join(" · ") ||
                          "Sem mais informações"}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
