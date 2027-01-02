import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import {
  FilterableItemGrid,
  type FilterableItem,
  type SortOption,
} from "@/components/items/filterable-item-grid";

const SORT_OPTIONS: SortOption[] = [
  { value: "status", label: "Em andamento" },
  { value: "alpha", label: "Ordem A–Z" },
  { value: "hours", label: "Mais horas" },
];

const ITEMS: FilterableItem[] = [
  {
    filterValue: "lido",
    statusRank: 2,
    progressValue: 100,
    card: {
      id: "1",
      title: "Volume 10",
      subtitle: "Autor A",
      status: "Lido",
      minutes: 60,
    },
  },
  {
    filterValue: "lendo",
    statusRank: 0,
    progressValue: 50,
    card: {
      id: "2",
      title: "Hábitos Atômicos",
      subtitle: "James Clear",
      status: "Lendo",
      minutes: 180,
    },
  },
  {
    filterValue: "lendo",
    statusRank: 0,
    progressValue: 20,
    card: {
      id: "3",
      title: "Volume 2",
      subtitle: "Autor A",
      status: "Lendo",
      minutes: 30,
    },
  },
];

describe("FilterableItemGrid", () => {
  it("busca ignorando acentos e maiúsculas/minúsculas", () => {
    render(
      <FilterableItemGrid
        category="leitura"
        items={ITEMS}
        filterOptions={[
          { value: "lendo", label: "Lendo" },
          { value: "lido", label: "Lido" },
        ]}
        filterGroupLabel="Filtrar por status"
        searchPlaceholder="Buscar por título ou autor..."
        sortOptions={SORT_OPTIONS}
      />,
    );

    const searchInput = screen.getByPlaceholderText("Buscar por título ou autor...");
    fireEvent.change(searchInput, { target: { value: "habitos atomicos" } });

    expect(screen.getByText("Hábitos Atômicos")).toBeTruthy();
    expect(screen.queryByText("Volume 10")).toBeNull();
    expect(screen.queryByText("Volume 2")).toBeNull();
  });

  it("exibe estado vazio com botão de limpar filtros quando nada corresponde", () => {
    render(
      <FilterableItemGrid
        category="leitura"
        items={ITEMS}
        filterOptions={[
          { value: "lendo", label: "Lendo" },
          { value: "quero-ler", label: "Quero ler" },
        ]}
        filterGroupLabel="Filtrar por status"
        searchPlaceholder="Buscar livro..."
        sortOptions={SORT_OPTIONS}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Quero ler/i }));
    expect(screen.getByText("Nenhum resultado encontrado para os filtros aplicados.")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(screen.getByText("Hábitos Atômicos")).toBeTruthy();
  });

  it("ordena alfabeticamente com comparação numérica natural (Volume 2 antes de Volume 10)", () => {
    render(
      <FilterableItemGrid
        category="leitura"
        items={ITEMS}
        filterOptions={[
          { value: "lendo", label: "Lendo" },
          { value: "lido", label: "Lido" },
        ]}
        filterGroupLabel="Filtrar por status"
        searchPlaceholder="Buscar livro..."
        sortOptions={SORT_OPTIONS}
      />,
    );

    const sortSelect = screen.getByLabelText("Ordenar por");
    fireEvent.change(sortSelect, { target: { value: "alpha" } });

    const titles = screen
      .getAllByText(/Hábitos Atômicos|Volume 2|Volume 10/)
      .map((el) => el.textContent);

    expect(titles).toEqual(["Hábitos Atômicos", "Volume 2", "Volume 10"]);
  });
});
