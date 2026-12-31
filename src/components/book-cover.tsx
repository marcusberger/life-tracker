import Image from "next/image";
import { cn } from "@/lib/utils";

/** Capa de livro (Open Library) com espaço reservado quando não há imagem. */
export function BookCover({ url, title, className }: { url?: string; title: string; className?: string }) {
  return (
    <span className={cn("relative block shrink-0 overflow-hidden rounded bg-muted", className)}>
      {url && <Image src={url} alt={`Capa de ${title}`} fill sizes="96px" className="object-cover" />}
    </span>
  );
}
