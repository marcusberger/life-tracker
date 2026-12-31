"use client";

import { useId, useState } from "react";
import { X } from "lucide-react";
import { BookCover } from "@/components/book-cover";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { saveItem, type BookSearchResult } from "@/lib/actions";
import { ITEM_KINDS, type ItemKind } from "@/lib/item-kinds";
import type { Book, Game, StudyTopic } from "@/lib/types";
import { BookSearch } from "./book-search";
import { Field, FormError, fieldProps } from "./field";
import { FormDialog, FormDialogFooter, type TriggerProps } from "./form-dialog";
import { useFormAction } from "./use-form-action";

type ItemOf<K extends ItemKind> = K extends "book" ? Book : K extends "game" ? Game : StudyTopic;

/** Diálogo de cadastro (sem `item`) ou edição (com `item`) de livro, jogo ou tópico. */
export function ItemFormDialog<K extends ItemKind>({
  kind,
  item,
  trigger,
}: {
  kind: K;
  item?: ItemOf<K>;
  trigger: TriggerProps;
}) {
  const meta = ITEM_KINDS[kind];
  return (
    <FormDialog
      trigger={trigger}
      title={item ? `Editar ${meta.noun}` : meta.newLabel}
      description={kind === "book" && !item ? "Busque o livro para preencher os dados automaticamente." : undefined}
    >
      {(close) => <ItemForm kind={kind} item={item} onSuccess={close} />}
    </FormDialog>
  );
}

function ItemForm({
  kind,
  item,
  onSuccess,
}: {
  kind: ItemKind;
  item?: Book | Game | StudyTopic;
  onSuccess: () => void;
}) {
  const uid = useId();
  const { pending, onSubmit, fieldError, formError } = useFormAction(saveItem.bind(null, kind, item?.id ?? null), {
    onSuccess,
  });
  const id = (name: string) => `${uid}-${name}`;
  const props = (name: string, hint?: boolean) => fieldProps(id(name), name, fieldError(name), hint);

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
      {kind === "book" ? (
        <BookFields book={item as Book | undefined} props={props} id={id} fieldError={fieldError} />
      ) : (
        <Field id={id("title")} label={kind === "study" ? "Tópico" : "Título"} error={fieldError("title")}>
          <Input {...props("title")} defaultValue={item?.title} required maxLength={200} autoFocus />
        </Field>
      )}

      {kind === "game" && (
        <Field id={id("platform")} label="Plataforma" error={fieldError("platform")}>
          <Input
            {...props("platform")}
            defaultValue={(item as Game | undefined)?.platform}
            maxLength={100}
            placeholder="PC, Switch, PS5..."
          />
        </Field>
      )}

      <Field id={id("status")} label="Status" error={fieldError("status")}>
        <NativeSelect {...props("status")} defaultValue={item?.status ?? ITEM_KINDS[kind].statuses[0].value} className="w-full">
          {ITEM_KINDS[kind].statuses.map((s) => (
            <NativeSelectOption key={s.value} value={s.value}>
              {s.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      {kind !== "book" && (
        <Field id={id("progress")} label="Progresso (%)" error={fieldError("progress")}>
          <Input
            {...props("progress")}
            type="number"
            inputMode="numeric"
            min={0}
            max={100}
            defaultValue={(item as Game | StudyTopic | undefined)?.progress ?? 0}
          />
        </Field>
      )}

      <FormError message={formError} />
      <FormDialogFooter pending={pending} submitLabel={item ? "Salvar" : "Cadastrar"} />
    </form>
  );
}

interface BookValues {
  title: string;
  author: string;
  totalPages?: number;
  coverUrl?: string;
}

function BookFields({
  book,
  props,
  id,
  fieldError,
}: {
  book?: Book;
  props: (name: string, hint?: boolean) => ReturnType<typeof fieldProps>;
  id: (name: string) => string;
  fieldError: (name: string) => string | undefined;
}) {
  const [values, setValues] = useState<BookValues>({
    title: book?.title ?? "",
    author: book?.author ?? "",
    totalPages: book?.totalPages || undefined,
    coverUrl: book?.coverUrl,
  });
  const set = (patch: Partial<BookValues>) => setValues((v) => ({ ...v, ...patch }));

  function fillFrom(result: BookSearchResult) {
    setValues({ title: result.title, author: result.author ?? "", totalPages: result.totalPages, coverUrl: result.coverUrl });
  }

  return (
    <>
      {!book && <BookSearch onSelect={fillFrom} />}

      <div className="flex gap-3">
        {values.coverUrl && (
          <div className="relative">
            <BookCover url={values.coverUrl} title={values.title} className="h-24 w-16" />
            <Button
              type="button"
              variant="secondary"
              size="icon-xs"
              className="absolute -top-2 -right-2 rounded-full"
              onClick={() => set({ coverUrl: undefined })}
              aria-label="Remover capa"
            >
              <X />
            </Button>
          </div>
        )}
        <input type="hidden" name="coverUrl" value={values.coverUrl ?? ""} />
        <div className="flex flex-1 flex-col gap-4">
          <Field id={id("title")} label="Título" error={fieldError("title")}>
            <Input
              {...props("title")}
              value={values.title}
              onChange={(e) => set({ title: e.target.value })}
              required
              maxLength={200}
            />
          </Field>
          <Field id={id("author")} label="Autor" error={fieldError("author")}>
            <Input
              {...props("author")}
              value={values.author}
              onChange={(e) => set({ author: e.target.value })}
              maxLength={200}
            />
          </Field>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Field id={id("pagesRead")} label="Páginas lidas" error={fieldError("pagesRead")}>
          <Input {...props("pagesRead")} type="number" inputMode="numeric" min={0} defaultValue={book?.pagesRead ?? 0} />
        </Field>
        <Field id={id("totalPages")} label="Total de páginas" error={fieldError("totalPages")}>
          <Input
            {...props("totalPages")}
            type="number"
            inputMode="numeric"
            min={1}
            value={values.totalPages ?? ""}
            onChange={(e) => set({ totalPages: e.target.value === "" ? undefined : Number(e.target.value) })}
          />
        </Field>
      </div>
    </>
  );
}
