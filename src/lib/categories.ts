import { Activity, BookOpen, Gamepad2, GraduationCap, type LucideIcon } from "lucide-react";
import type { CategoryId } from "./types";

export interface CategoryMeta {
  id: CategoryId;
  label: string;
  href: string;
  icon: LucideIcon;
  /** Cor CSS (variável de tema) usada em gráficos e destaques */
  color: string;
}

export const CATEGORIES: CategoryMeta[] = [
  { id: "leitura", label: "Leitura", href: "/livros", icon: BookOpen, color: "var(--chart-1)" },
  { id: "jogos", label: "Jogos", href: "/jogos", icon: Gamepad2, color: "var(--chart-2)" },
  { id: "estudos", label: "Estudos", href: "/estudos", icon: GraduationCap, color: "var(--chart-3)" },
  { id: "esporte", label: "Esporte", href: "/atividades", icon: Activity, color: "var(--chart-4)" },
];

export const CATEGORY_BY_ID = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
) as Record<CategoryId, CategoryMeta>;
